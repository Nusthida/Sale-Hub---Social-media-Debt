import React, { useState } from 'react';
import { LogOut, Send } from 'lucide-react';
import { Avatar } from '../Avatar';
import { useStore } from '../../context/StoreContext';
import type { UserAccount } from '../../types/models';

interface ProfileTabProps {
  user: UserAccount;
  onLogout: () => void;
}

export const ProfileTab: React.FC<ProfileTabProps> = ({ user, onLogout }) => {
  const { updateSocialCard, submitSocialJoinRequest, showToast } = useStore();
  const [fb, setFb] = useState('');
  const [tiktok, setTiktok] = useState('');
  const [tagline, setTagline] = useState('');

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateSocialCard(user.emp_id, { avatar_url: reader.result });
        showToast('อัปเดตรูปโปรไฟล์เรียบร้อย', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApplySocial = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fb.trim() && !tiktok.trim()) {
      showToast('กรุณาระบุชื่อช่อง Facebook หรือ TikTok อย่างน้อย 1 ช่องทาง', 'error');
      return;
    }
    submitSocialJoinRequest(user.emp_id, {
      fb_channel: fb.trim(),
      tiktok_channel: tiktok.trim(),
      tagline: tagline.trim() || 'ที่ปรึกษาทางการเงินและสินเชื่อ',
    });
    showToast('ส่งคำขอเข้าร่วม Social Media Club เรียบร้อย รอ Admin อนุมัติ', 'success');
    setFb('');
    setTiktok('');
    setTagline('');
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar
            src={user.avatar_url}
            name={`${user.first_name} ${user.last_name}`}
            className="w-16 h-16 rounded-2xl border border-slate-200"
          />
          <div className="flex-1 min-w-[180px]">
            <h1 className="text-lg font-bold text-[#002D63]">
              {user.first_name} {user.last_name}
            </h1>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              {user.emp_id} · {user.position_code} · {user.branch_name}
            </p>
            <p className="text-xs text-slate-500">
              {user.zone} · {user.region}
            </p>
          </div>
          <label className="px-3 py-2 border border-slate-300 hover:bg-slate-50 rounded-lg text-xs font-medium text-slate-700 cursor-pointer whitespace-nowrap">
            เปลี่ยนรูปโปรไฟล์
            <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
          </label>
        </div>

        <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
          <span className="text-xs text-slate-500">
            สถานะ Social Club:{' '}
            <strong className="text-[#002D63]">
              {user.is_social_member
                ? `สมาชิก (Member ID: ${user.member_id || '-'})`
                : user.member_status === 'Pending'
                ? 'รออนุมัติจาก Admin'
                : 'ยังไม่เป็นสมาชิก'}
            </strong>
          </span>
          <button
            type="button"
            onClick={onLogout}
            className="px-4 py-2 border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </div>

      {!user.is_social_member && user.member_status !== 'Pending' && (
        <form onSubmit={handleApplySocial} className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#002D63]">สมัครเข้าร่วม Social Media Club</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              รับการ์ดสมาชิก 16:9 ตาราง Live และสิทธิ์บันทึกยอดจาก Social เพิ่มเติม
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <input
              type="text"
              value={fb}
              onChange={(e) => setFb(e.target.value)}
              placeholder="ชื่อช่อง Facebook"
              className="px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
            />
            <input
              type="text"
              value={tiktok}
              onChange={(e) => setTiktok(e.target.value)}
              placeholder="ชื่อช่อง TikTok"
              className="px-3 py-2 border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
            />
          </div>
          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="คำแนะนำตัวบนการ์ด (Tagline)"
            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
          />
          <button
            type="submit"
            className="px-5 py-2.5 bg-[#F68B1F] hover:bg-[#E07810] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5"
          >
            <Send className="h-3.5 w-3.5" />
            <span>ส่งคำขอเข้าร่วม</span>
          </button>
        </form>
      )}
    </div>
  );
};
