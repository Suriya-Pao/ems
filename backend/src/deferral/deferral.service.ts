import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateDeferralRequestDto } from './dto/create-deferral-request.dto.js';

function dateOnly(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value))
    throw new BadRequestException('วันที่ต้องอยู่ในรูปแบบ YYYY-MM-DD');
  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new BadRequestException('วันที่ไม่ถูกต้อง');
  }
  return date;
}

// เลือกบทบาทผู้อนุมัติตามนโยบาย Criticality A
export function requiredApprover(
  criticality: string,
  cycleDue: Date,
  requested: Date,
  approvedCount: number,
): string {
  const days = Math.round(
    (requested.getTime() - cycleDue.getTime()) / 86_400_000,
  );
  return criticality === 'A' && (days > 30 || approvedCount >= 2)
    ? 'department_manager'
    : 'supervisor';
}

@Injectable()
export class DeferralService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, body: CreateDeferralRequestDto) {
    if (
      !body ||
      !Number.isSafeInteger(body.equipmentId) ||
      body.equipmentId <= 0
    ) {
      throw new BadRequestException('ต้องระบุรหัสอุปกรณ์เป็นจำนวนเต็มบวก');
    }
    const user = await this.prisma.appUser.findUnique({
      where: { id: userId },
    });

    if (!user) throw new NotFoundException('ไม่พบผู้ใช้');

    if (user.role !== 'requester')
      throw new ForbiddenException('เฉพาะผู้ยื่นคำขอเท่านั้นที่ส่งคำขอได้');
    const equipment = await this.prisma.equipment.findUnique({
      where: { id: body.equipmentId },
    });

    if (!equipment) throw new NotFoundException('ไม่พบอุปกรณ์');

    const requested = dateOnly(body.requestedDueDate);
    if (requested <= equipment.nextDueDate)
      throw new BadRequestException('วันที่ขอเลื่อนต้องอยู่หลังกำหนดตรวจปัจจุบัน');

    if (!body.reason?.trim()) throw new BadRequestException('ต้องระบุเหตุผล');
    const existing = await this.prisma.deferralRequest.findMany({
      where: { equipmentId: equipment.id },
      orderBy: { id: 'asc' },
    });

    if (existing.some((item) => item.status === 'PENDING'))
      throw new ConflictException('อุปกรณ์นี้มีคำขอที่รอพิจารณาอยู่แล้ว');
    // Assumption: seed data starts a new cycle; a cycle remains open until inspection completion is modeled.
    const cycleDue = existing[0]?.cycleOriginalDueDate ?? equipment.nextDueDate;
    const approver = requiredApprover(
      equipment.criticality,
      cycleDue,
      requested,
      existing.filter((item) => item.status === 'APPROVED').length,
    );

    return this.prisma.deferralRequest.create({
      data: {
        equipmentId: equipment.id,
        requesterId: user.id,
        originalDueDate: equipment.nextDueDate,
        cycleOriginalDueDate: cycleDue,
        requestedDueDate: requested,
        reason: body.reason.trim(),
        requiredApproverRole: approver,
      },
    });
  }

  async pending(userId: number) {
    const user = await this.prisma.appUser.findUnique({
      where: { id: userId },
    });
    if (!user) throw new NotFoundException('ไม่พบผู้ใช้');
    if (user.role !== 'supervisor' && user.role !== 'department_manager') {
      throw new ForbiddenException('เฉพาะผู้อนุมัติเท่านั้นที่ดูคำขอรอพิจารณาได้');
    }
    return this.prisma.deferralRequest.findMany({
      where: { status: 'PENDING', requiredApproverRole: user.role },
      include: { equipment: true, requester: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async review(id: number, userId: number, approve: boolean) {
    const reviewer = await this.prisma.appUser.findUnique({
      where: { id: userId },
    });
    if (!reviewer) throw new NotFoundException('ไม่พบผู้ใช้');
    const request = await this.prisma.deferralRequest.findUnique({
      where: { id },
    });
    if (!request) throw new NotFoundException('ไม่พบคำขอ');
    if (request.status !== 'PENDING')
      throw new ConflictException('คำขอนี้ได้รับการพิจารณาแล้ว');
    if (reviewer.role !== request.requiredApproverRole)
      throw new ForbiddenException('บทบาทของคุณไม่มีสิทธิ์พิจารณาคำขอนี้');
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.deferralRequest.updateMany({
        where: { id, status: 'PENDING' },
        data: {
          status: approve ? 'APPROVED' : 'REJECTED',
          reviewedById: userId,
          reviewedAt: new Date(),
        },
      });
      if (updated.count !== 1)
        throw new ConflictException('คำขอนี้ได้รับการพิจารณาแล้ว');
      if (approve) {
        const changed = await tx.equipment.updateMany({
          where: {
            id: request.equipmentId,
            nextDueDate: request.originalDueDate,
          },
          data: { nextDueDate: request.requestedDueDate },
        });
        if (changed.count !== 1)
          throw new ConflictException(
            'กำหนดตรวจเปลี่ยนไปหลังจากยื่นคำขอ กรุณาตรวจสอบอีกครั้ง',
          );
      }
      return tx.deferralRequest.findUniqueOrThrow({ where: { id } });
    });
  }
}
