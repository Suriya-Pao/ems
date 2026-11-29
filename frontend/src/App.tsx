import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, type DeferralRequest, type Equipment } from './api.ts';

const users = [
  { id: 1, name: 'Somchai Thongdee', role: 'requester' },
  { id: 2, name: 'Nattaya Pornsawan', role: 'requester' },
  { id: 3, name: 'Wichai Kaewsri', role: 'supervisor' },
  { id: 4, name: 'Pensri Maneerat', role: 'supervisor' },
  { id: 5, name: 'Anan Siriwat', role: 'department_manager' },
] as const;

type View = 'equipment' | 'request' | 'pending';
const date = (value: string) => value.slice(0, 10);

export default function App() {
  const [userId, setUserId] = useState(1);
  const [view, setView] = useState<View>('equipment');
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [pending, setPending] = useState<DeferralRequest[]>([]);
  const [equipmentId, setEquipmentId] = useState('');
  const [requestedDueDate, setRequestedDueDate] = useState('');
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const user = users.find((item) => item.id === userId)!;

  const refresh = useCallback(async () => {
    try {
      const items = await api<Equipment[]>('/equipment', userId);
      setEquipment(items);
      if (!equipmentId && items.length) setEquipmentId(String(items[0].id));
      if (user.role !== 'requester') {
        setPending(await api<DeferralRequest[]>('/deferral-requests/pending', userId));
      } else {
        setPending([]);
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'โหลดข้อมูลไม่สำเร็จ');
    }
  }, [userId, user.role, equipmentId]);

  useEffect(() => { void refresh(); }, [refresh]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setNotice('');
    try {
      const request = await api<{ requiredApproverRole: string }>('/deferral-requests', userId, {
        method: 'POST', body: JSON.stringify({ equipmentId: Number(equipmentId), requestedDueDate, reason }),
      });
      setNotice(`ส่งคำขอแล้ว ผู้พิจารณา: ${request.requiredApproverRole === 'supervisor' ? 'หัวหน้างาน' : 'ผู้จัดการฝ่าย'}`);
      setReason(''); setRequestedDueDate('');
      await refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'ส่งคำขอไม่สำเร็จ');
    } finally { setBusy(false); }
  }

  async function review(id: number, action: 'approve' | 'reject') {
    setBusy(true); setNotice('');
    try {
      await api(`/deferral-requests/${id}/${action}`, userId, { method: 'POST' });
      setNotice(action === 'approve' ? 'อนุมัติแล้วและอัปเดตกำหนดตรวจ' : 'ปฏิเสธคำขอแล้ว');
      await refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'ดำเนินการไม่สำเร็จ');
    } finally { setBusy(false); }
  }

  const selected = equipment.find((item) => item.id === Number(equipmentId));

  return <main className="page">
    <header>
      <div><h1>เลื่อนกำหนดตรวจสอบอุปกรณ์</h1><p>Equipment inspection deferral</p></div>
      <label>ผู้ใช้ปัจจุบัน
        <select value={userId} onChange={(event) => { setUserId(Number(event.target.value)); setNotice(''); }}>
          {users.map((item) => <option key={item.id} value={item.id}>{item.name} ({item.role})</option>)}
        </select>
      </label>
    </header>

    <nav aria-label="หน้าหลัก">
      <button className={view === 'equipment' ? 'active' : ''} onClick={() => setView('equipment')}>รายการอุปกรณ์</button>
      <button className={view === 'request' ? 'active' : ''} onClick={() => setView('request')}>ยื่นคำขอ</button>
      <button className={view === 'pending' ? 'active' : ''} onClick={() => setView('pending')}>รออนุมัติ {user.role !== 'requester' && `(${pending.length})`}</button>
    </nav>

    {notice && <p className="notice" role="status">{notice}</p>}

    {view === 'equipment' && <section>
      <h2>รายการอุปกรณ์</h2>
      <div className="table-wrap"><table><thead><tr><th>รหัส</th><th>ชื่ออุปกรณ์</th><th>ตำแหน่ง</th><th>ระดับ</th><th>กำหนดตรวจ</th><th></th></tr></thead>
        <tbody>{equipment.map((item) => <tr key={item.id}><td>{item.tagNo}</td><td>{item.name}</td><td>{item.location}</td><td>{item.criticality}</td><td>{date(item.nextDueDate)}</td><td><button onClick={() => { setEquipmentId(String(item.id)); setView('request'); }}>ขอเลื่อน</button></td></tr>)}</tbody>
      </table></div>
      {!equipment.length && <p>ไม่พบอุปกรณ์</p>}
    </section>}

    {view === 'request' && <section className="form-section">
      <h2>ยื่นคำขอเลื่อนกำหนด</h2>
      {user.role !== 'requester' ? <p>เลือกผู้ใช้ที่มีบทบาท requester เพื่อยื่นคำขอ</p> : <form onSubmit={(event) => void submit(event)}>
        <label>อุปกรณ์<select value={equipmentId} onChange={(event) => setEquipmentId(event.target.value)} required>
          {equipment.map((item) => <option key={item.id} value={item.id}>{item.tagNo} — {item.name}</option>)}
        </select></label>
        {selected && <p className="hint">ระดับ {selected.criticality} · กำหนดเดิม {date(selected.nextDueDate)}</p>}
        <label>วันที่ต้องการเลื่อนไป<input type="date" value={requestedDueDate} min={selected ? date(selected.nextDueDate) : undefined} onChange={(event) => setRequestedDueDate(event.target.value)} required /></label>
        <label>เหตุผล<textarea value={reason} onChange={(event) => setReason(event.target.value)} rows={4} required /></label>
        <button className="primary" type="submit" disabled={busy || !equipment.length}>ส่งคำขอ</button>
      </form>}
    </section>}

    {view === 'pending' && <section>
      <h2>คำขอรออนุมัติ</h2>
      {user.role === 'requester' ? <p>เลือกหัวหน้างานหรือผู้จัดการฝ่ายเพื่อดูคำขอที่รอพิจารณา</p> : <>
        <p className="hint">แสดงเฉพาะคำขอที่ต้องใช้บทบาท {user.role}</p>
        <div className="table-wrap"><table><thead><tr><th>อุปกรณ์</th><th>ผู้ยื่น</th><th>กำหนดเดิม</th><th>วันที่ขอใหม่</th><th>เหตุผล</th><th>การตัดสินใจ</th></tr></thead>
          <tbody>{pending.map((item) => <tr key={item.id}><td>{item.equipment.tagNo}</td><td>{item.requester.fullName}</td><td>{date(item.originalDueDate)}</td><td>{date(item.requestedDueDate)}</td><td>{item.reason}</td><td className="actions"><button disabled={busy} onClick={() => void review(item.id, 'approve')}>อนุมัติ</button><button disabled={busy} onClick={() => void review(item.id, 'reject')}>ปฏิเสธ</button></td></tr>)}</tbody>
        </table></div>
        {!pending.length && <p>ไม่มีคำขอที่รอการพิจารณา</p>}
      </>}
    </section>}
  </main>;
}
