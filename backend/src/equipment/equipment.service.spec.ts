import { Test, TestingModule } from '@nestjs/testing';
import { EquipmentService } from './equipment.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

describe('EquipmentService', () => {
  let service: EquipmentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [EquipmentService, { provide: PrismaService, useValue: { equipment: { findMany: vi.fn() } } }],
    }).compile();

    service = module.get<EquipmentService>(EquipmentService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
