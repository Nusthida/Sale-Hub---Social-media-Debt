import React, { useMemo, useState } from 'react';
import { CalendarPlus, Check, ExternalLink } from 'lucide-react';
import { Modal } from '../Modal';
import { getActivateProgress, getTodayISO } from '../../lib/analytics';
import { isSafeHttpUrl } from '../../lib/security';
import { useStore } from '../../context/StoreContext';
import type { ActivityType, UserAccount } from '../../types/models';

interface ActivitiesTabProps {
  user: UserAccount;
}

export const ActivitiesTab: React.FC<ActivitiesTabProps> = ({ user }) => {
  const { db, addSocialActivity, markLiveDone, cancelActivity, showToast } = useStore();
  const [actType, setActType] = useState<ActivityType>('Post');
  const [platform, setPlatform] = useState<'Facebook' | 'TikTok'>('TikTok');
  const [actDate, setActDate] = useState(getTodayISO());
  const [actTime, setActTime] = useState('19:30');
  const [topic, setTopic] = useState('');
  const [link, setLink] = useState('');
  const [backdateReason, setBackdateReason] = useState('');

  // Mark Live Done modal
  const [liveModalId, setLiveModalId] = useState<string | null>(null);
  const [liveEvidence, setLiveEvidence] = useState('');

  const criteria = db?.activate_criteria;
  const isBackdated = useMemo(() => {
    if (!criteria || !actDate) return false;
    const today = new Date(getTodayISO());
    const picked = new Date(actDate);
    const diff = Math.floor((today.getTime() - picked.getTime()) / (1000 * 60 * 60 * 24));
    return diff > criteria.backdate_limit_days;
  }, [actDate, criteria]);

  if (!db || !criteria) return null;

  const prog = getActivateProgress(user.emp_id, db.social_activities, criteria);
  const myActs = db.social_activities.filter((a) => a.emp_id === user.emp_id);
  const plannedLives = myActs.filter((a) => a.activity_type === 'Live' && a.activity_status === 'วางแผน');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addSocialActivity({
      emp_id: user.emp_id,
      activity_type: actType,
      platform,
      activity_date: actDate,
      activity_time: actTime,
      topic,
      evidence_link: link,
      backdate_reason: backdateReason,
    });
    if (!res.ok) {
      showToast(res.error || 'บันทึกกิจกรรมไม่สำเร็จ', 'error');
      return;
    }
    showToast('บันทึกกิจกรรมเรียบร้อยแล้ว', 'success');
    setTopic('');
    setLink('');
    setBackdateReason('');
  };

  const handleConfirmLiveDone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveModalId) return;
    markLiveDone(liveModalId, liveEvidence);
    setLiveModalId(null);
    setLiveEvidence('');
    showToast('อัปเดตสถานะ Live แล้ว และส่งให้หัวหน้าทีมตรวจสอบเรียบร้อย', 'success');
  };

  return (
    <div className="max-w-4xl space-y-6">
      {/* Progress Header */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-bold text-[#002D63]">ตาราง Live &amp; กิจกรรม Activate</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            เกณฑ์เดือน {db.current_period_label}: Post {criteria.min_post} · Clip {criteria.min_clip} · Live {criteria.min_live} (ย้อนหลังได้ไม่เกิน {criteria.backdate_limit_days} วัน)
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-[#002D63] font-semibold">
          Post {prog.post}/{criteria.min_post} · Clip {prog.clip}/{criteria.min_clip} · Live {prog.live}/{criteria.min_live}
        </div>
      </section>

      {/* Planned Lives */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[#002D63]">
          ตาราง Live ที่วางแผนไว้ ({plannedLives.length})
        </h2>
        {plannedLives.length === 0 ? (
          <p className="text-xs text-slate-400">ไม่มีรายการ Live ที่รอทำ</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {plannedLives.map((live) => (
              <div key={live.activity_id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-800">{live.topic}</p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {live.activity_date} · {live.activity_time} น. · {live.platform}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setLiveModalId(live.activity_id);
                      setLiveEvidence('');
                    }}
                    className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Live แล้ว</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      cancelActivity(live.activity_id);
                      showToast('ยกเลิกตาราง Live เรียบร้อย', 'info');
                    }}
                    className="px-3 py-2 border border-slate-300 hover:bg-slate-50 text-slate-600 text-xs font-medium rounded-lg whitespace-nowrap"
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* New Activity Form */}
      <form onSubmit={handleAdd} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-[#002D63] inline-flex items-center gap-2">
          <CalendarPlus className="h-4 w-4 text-[#F68B1F]" />
          <span>บันทึกกิจกรรมใหม่ / ลงตาราง Live ล่วงหน้า</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">ประเภท</label>
            <select
              value={actType}
              onChange={(e) => setActType(e.target.value as ActivityType)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none focus:border-[#0056B3]"
            >
              <option value="Post">Post (โพสต์)</option>
              <option value="Clip">Clip (คลิปสั้น)</option>
              <option value="Live">Live (ไลฟ์สด)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">แพลตฟอร์ม</label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value as 'Facebook' | 'TikTok')}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl bg-white outline-none focus:border-[#0056B3]"
            >
              <option value="TikTok">TikTok</option>
              <option value="Facebook">Facebook</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">วันที่</label>
            <input
              type="date"
              value={actDate}
              onChange={(e) => setActDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">เวลา</label>
            <input
              type="time"
              value={actTime}
              onChange={(e) => setActTime(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
            />
          </div>
        </div>

        {isBackdated && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-2 text-xs">
            <p className="font-semibold text-amber-800">
              บันทึกย้อนหลังเกิน {criteria.backdate_limit_days} วัน — กรุณาระบุเหตุผลเพื่อให้หัวหน้าทีมพิจารณา
            </p>
            <input
              type="text"
              value={backdateReason}
              onChange={(e) => setBackdateReason(e.target.value)}
              placeholder="เช่น ติดงานออกบูธนอกสถานที่"
              className="w-full px-3 py-2 bg-white border border-amber-300 rounded-lg outline-none"
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">หัวข้อ / ผลิตภัณฑ์ที่นำเสนอ *</label>
            <input
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="เช่น แนะนำรีไฟแนนซ์บ้านลดดอกเบี้ย"
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
            />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">ลิงก์หลักฐาน (เว้นว่างได้หากลงตารางล่วงหน้า)</label>
            <input
              type="text"
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
            />
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 bg-[#002D63] hover:bg-[#0056B3] text-white text-xs font-semibold rounded-xl transition-colors"
        >
          บันทึกกิจกรรม
        </button>
      </form>

      {/* History Table */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-[#002D63]">ประวัติกิจกรรมของฉัน ({myActs.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">วันที่</th>
                <th className="px-4 py-3 font-semibold">ประเภท</th>
                <th className="px-4 py-3 font-semibold">หัวข้อ</th>
                <th className="px-4 py-3 font-semibold">แพลตฟอร์ม</th>
                <th className="px-4 py-3 font-semibold">สถานะ</th>
                <th className="px-4 py-3 font-semibold">ลิงก์</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myActs.map((a) => (
                <tr key={a.activity_id} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-600 whitespace-nowrap">{a.activity_date}</td>
                  <td className="px-4 py-3 font-semibold text-[#002D63]">{a.activity_type}</td>
                  <td className="px-4 py-3 text-slate-800">
                    {a.topic}
                    {a.is_backdated && <span className="ml-2 text-amber-700 font-medium">(ย้อนหลัง)</span>}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{a.platform}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={
                        a.review_status === 'ผ่าน'
                          ? 'text-emerald-700 font-semibold'
                          : a.review_status === 'ส่งกลับ'
                          ? 'text-rose-700 font-semibold'
                          : 'text-amber-700 font-medium'
                      }
                    >
                      {a.activity_status} · {a.review_status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {isSafeHttpUrl(a.evidence_link) ? (
                      <a
                        href={a.evidence_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0056B3] hover:underline inline-flex items-center gap-1"
                      >
                        <span>เปิด</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-slate-400">-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <Modal
        open={Boolean(liveModalId)}
        onClose={() => setLiveModalId(null)}
        title="ยืนยันการ Live เสร็จสิ้น"
        subtitle="แนบลิงก์หลักฐานเพื่อส่งให้หัวหน้าทีมตรวจสอบและนับเข้าเกณฑ์ Activate"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleConfirmLiveDone} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">ลิงก์คลิป/ไลฟ์ย้อนหลัง</label>
            <input
              type="text"
              value={liveEvidence}
              onChange={(e) => setLiveEvidence(e.target.value)}
              placeholder="https://tiktok.com/..."
              className="w-full px-3 py-2.5 border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setLiveModalId(null)}
              className="px-4 py-2 border border-slate-300 rounded-xl text-slate-600 font-medium"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-semibold"
            >
              ยืนยันส่งตรวจ
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
