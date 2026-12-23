import React, { useState } from 'react';
import { Download, Image as ImageIcon, RotateCcw, Save } from 'lucide-react';
import { SocialMemberCard } from '../SocialMemberCard';
import { calcEmployeeCreditStats } from '../../lib/analytics';
import { downloadSocialCardPng } from '../../lib/cardCanvas';
import { useStore } from '../../context/StoreContext';
import type { UserAccount } from '../../types/models';

interface MySocialCardTabProps {
  user: UserAccount;
}

export const MySocialCardTab: React.FC<MySocialCardTabProps> = ({ user }) => {
  const { db, updateSocialCard, showToast } = useStore();
  const [displayName, setDisplayName] = useState(user.card_display_name || `${user.first_name} ${user.last_name}`);
  const [fbChannel, setFbChannel] = useState(user.fb_channel || '');
  const [tiktokChannel, setTiktokChannel] = useState(user.tiktok_channel || '');
  const [tagline, setTagline] = useState(user.card_tagline || '');
  const [downloading, setDownloading] = useState(false);

  if (!db) return null;

  const stats = calcEmployeeCreditStats(user.emp_id, db.sales_entries);

  const previewUser: UserAccount = {
    ...user,
    card_display_name: displayName,
    fb_channel: fbChannel,
    tiktok_channel: tiktokChannel,
    card_tagline: tagline,
  };

  const handleUploadAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast('ขนาดรูปโปรไฟล์ควรไม่เกิน 2 MB', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateSocialCard(user.emp_id, { avatar_url: reader.result });
        showToast('อัปเดตรูปโปรไฟล์บนการ์ดเรียบร้อย', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleUploadBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      showToast('ขนาดรูปพื้นหลังควรไม่เกิน 3 MB', 'warning');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateSocialCard(user.emp_id, { card_bg_url: reader.result });
        showToast('อัปโหลดพื้นหลังการ์ดสำเร็จ', 'success');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    updateSocialCard(user.emp_id, {
      card_display_name: displayName.trim() || `${user.first_name} ${user.last_name}`,
      fb_channel: fbChannel.trim(),
      tiktok_channel: tiktokChannel.trim(),
      card_tagline: tagline.trim(),
    });
    showToast('บันทึกข้อมูลการ์ด Social Media เรียบร้อย', 'success');
  };

  const handleDownloadPng = async () => {
    setDownloading(true);
    try {
      await downloadSocialCardPng(previewUser);
      showToast('ดาวน์โหลดไฟล์ภาพการ์ดขนาด 1600×900 PNG เรียบร้อย', 'success');
    } catch {
      showToast('ไม่สามารถสร้างไฟล์ภาพได้ กรุณาลองใหม่อีกครั้ง', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Card Preview + Download */}
      <div className="lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-bold text-[#002D63]">การ์ดสมาชิก Social Media (16:9)</h1>
            <p className="text-xs text-slate-500">แก้ไขข้อมูลทางขวาเพื่อดูตัวอย่างบนการ์ดแบบเรียลไทม์</p>
          </div>
          <div className="flex items-center gap-2">
            <label className="px-3 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-medium rounded-lg cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap">
              <ImageIcon className="h-3.5 w-3.5" />
              <span>อัปโหลดพื้นหลัง</span>
              <input type="file" accept="image/*" onChange={handleUploadBg} className="hidden" />
            </label>
            {user.card_bg_url && (
              <button
                type="button"
                onClick={() => {
                  updateSocialCard(user.emp_id, { card_bg_url: null });
                  showToast('กลับไปใช้พื้นหลังมาตรฐานแล้ว', 'info');
                }}
                className="px-3 py-2 bg-white hover:bg-rose-50 border border-slate-200 text-rose-600 text-xs font-medium rounded-lg inline-flex items-center gap-1 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>รีเซ็ต</span>
              </button>
            )}
          </div>
        </div>

        <SocialMemberCard
          member={previewUser}
          activities={db.social_activities}
          criteria={db.activate_criteria}
          socialSalesAmount={stats.socialTotal}
          showSalesAmount
          showFooter
        />

        <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            ส่งออกไฟล์ภาพความละเอียดสูง <span className="font-mono font-semibold text-[#002D63]">1600×900 PNG</span> พร้อมนำไปโพสต์ประชาสัมพันธ์
          </div>
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPng}
            className="px-4 py-2.5 bg-[#F68B1F] hover:bg-[#E07810] text-white text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            <span>{downloading ? 'กำลังสร้างภาพ...' : 'ดาวน์โหลดการ์ด PNG'}</span>
          </button>
        </div>
      </div>

      {/* Right: Edit Panel */}
      <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#002D63] border-b border-slate-100 pb-3">
          แก้ไขข้อมูลบนการ์ด
        </h2>

        <div className="text-xs">
          <label className="block font-semibold text-slate-700 mb-1.5">อัปโหลดรูปโปรไฟล์</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleUploadAvatar}
            className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-100 file:text-[#002D63] file:font-semibold hover:file:bg-slate-200 cursor-pointer"
          />
        </div>

        <div className="text-xs">
          <label className="block font-semibold text-slate-700 mb-1">ชื่อที่แสดงบนการ์ด</label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
          />
        </div>

        <div className="text-xs">
          <label className="block font-semibold text-slate-700 mb-1">ชื่อช่อง Facebook</label>
          <input
            type="text"
            value={fbChannel}
            onChange={(e) => setFbChannel(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
          />
        </div>

        <div className="text-xs">
          <label className="block font-semibold text-slate-700 mb-1">ชื่อช่อง TikTok</label>
          <input
            type="text"
            value={tiktokChannel}
            onChange={(e) => setTiktokChannel(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
          />
        </div>

        <div className="text-xs">
          <label className="block font-semibold text-slate-700 mb-1">คำแนะนำตัว (Tagline)</label>
          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl outline-none focus:border-[#0056B3]"
          />
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="w-full py-2.5 bg-[#002D63] hover:bg-[#0056B3] text-white text-sm font-semibold rounded-xl inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Save className="h-4 w-4" />
          <span>บันทึกข้อมูลการ์ด</span>
        </button>
      </div>
    </div>
  );
};
