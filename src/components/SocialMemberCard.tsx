import React, { useState } from 'react';
import { Calendar, Lock, MapPin, UserCheck, CreditCard } from 'lucide-react';
import { formatTHB, getActivateProgress } from '../lib/analytics';
import type { ActivateCriteria, SocialActivity, UserAccount } from '../types/models';

interface SocialMemberCardProps {
  member: UserAccount;
  activities: SocialActivity[];
  criteria: ActivateCriteria;
  socialSalesAmount?: number;
  showSalesAmount?: boolean;
  showFooter?: boolean;
}

export const SocialMemberCard: React.FC<SocialMemberCardProps> = ({
  member,
  activities,
  criteria,
  socialSalesAmount = 0,
  showSalesAmount = false,
  showFooter = true,
}) => {
  const [avatarBroken, setAvatarBroken] = useState(false);
  const prog = getActivateProgress(member.emp_id, activities, criteria);
  const nextLive = activities.find(
    (a) => a.emp_id === member.emp_id && a.activity_type === 'Live' && a.activity_status === 'วางแผน',
  );
  const hasCustomBg = Boolean(member.card_bg_url);
  const displayName = member.card_display_name || `${member.first_name} ${member.last_name}`;

  return (
    <div className="space-y-2.5">
      <div className="member-card-wrapper">
        <div
          className="member-card border border-slate-200"
          style={
            hasCustomBg
              ? { backgroundImage: `url("${member.card_bg_url}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
              : undefined
          }
        >
          {!hasCustomBg && (
            <>
              <div className="mc-sparkles" />
              <div className="mc-glass-frame">
                <div className="mc-header">
                  <div
                    className="font-bold tracking-tight leading-none"
                    style={{ fontSize: '5.4cqi' }}
                  >
                    <span className="text-[#0066FF]">t</span>
                    <span className="text-[#F68B1F]">t</span>
                    <span className="text-[#002D63]">b</span>
                  </div>
                  <div className="w-px h-[55%] bg-slate-300" />
                  <div
                    className="font-bold text-[#002D63] whitespace-nowrap"
                    style={{ fontSize: '3.2cqi' }}
                  >
                    Social Media Club Member Card
                  </div>
                </div>
                <div className="mc-accent-bar" />
              </div>
            </>
          )}

          {/* Profile Image */}
          {!avatarBroken && member.avatar_url ? (
            <img
              src={member.avatar_url}
              alt={displayName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarBroken(true)}
              className="object-cover object-top bg-white"
              style={{
                position: 'absolute',
                top: '31%',
                left: '6.8%',
                width: '20.5%',
                height: '45.5%',
                borderRadius: '2.2cqi',
                border: '0.6cqi solid #ffffff',
                zIndex: 4,
              }}
            />
          ) : (
            <div
              className="bg-[#002D63] text-white flex items-center justify-center font-bold"
              style={{
                position: 'absolute',
                top: '31%',
                left: '6.8%',
                width: '20.5%',
                height: '45.5%',
                borderRadius: '2.2cqi',
                border: '0.6cqi solid #ffffff',
                fontSize: '5cqi',
                zIndex: 4,
              }}
            >
              {member.first_name.slice(0, 1)}
            </div>
          )}

          {/* Certified Badge */}
          <div
            className="text-center text-white leading-tight"
            style={{
              position: 'absolute',
              top: '67%',
              left: '8.8%',
              width: '16.5%',
              zIndex: 5,
              background: '#002D63',
              border: '0.35cqi solid #F68B1F',
              borderRadius: '999px',
              padding: '0.7cqi 0.9cqi',
            }}
          >
            <div className="font-bold text-[#FDBA74]" style={{ fontSize: '1.15cqi' }}>
              CERTIFIED
            </div>
            <div className="font-medium text-white" style={{ fontSize: '1.05cqi' }}>
              Social Media 2026
            </div>
          </div>

          {/* Name & Position */}
          <div
            className="font-bold text-[#003366] whitespace-nowrap overflow-hidden text-ellipsis"
            style={{ position: 'absolute', top: '28.5%', left: '31.5%', maxWidth: '64%', fontSize: '4.1cqi', zIndex: 4 }}
          >
            {displayName}
          </div>
          <div
            className="font-semibold text-[#D97736] whitespace-nowrap overflow-hidden text-ellipsis"
            style={{ position: 'absolute', top: '38.8%', left: '31.5%', maxWidth: '64%', fontSize: '2.1cqi', zIndex: 4 }}
          >
            {member.position_th || member.position_code}
          </div>

          {!hasCustomBg && (
            <div
              style={{
                position: 'absolute',
                top: '45.5%',
                left: '31.5%',
                width: '61%',
                height: '1px',
                background: 'rgba(0, 45, 99, 0.35)',
                zIndex: 4,
              }}
            />
          )}

          {/* 4 Info Rows */}
          <div
            className="flex items-center font-bold text-[#003366] whitespace-nowrap"
            style={{ position: 'absolute', top: '48.2%', left: '31.5%', gap: '1cqi', fontSize: '1.8cqi', zIndex: 4 }}
          >
            <UserCheck style={{ width: '2cqi', height: '2cqi' }} />
            <span>รหัสพนักงาน :</span>
            <span className="font-semibold font-mono tabular-nums">{member.emp_id}</span>
          </div>
          <div
            className="flex items-center font-bold text-[#003366] whitespace-nowrap"
            style={{ position: 'absolute', top: '52.6%', left: '31.5%', gap: '1cqi', fontSize: '1.8cqi', zIndex: 4 }}
          >
            <CreditCard style={{ width: '2cqi', height: '2cqi' }} />
            <span>Member ID :</span>
            <span className="font-semibold font-mono tabular-nums">{member.member_id || '-'}</span>
          </div>
          <div
            className="flex items-center font-bold text-[#003366] whitespace-nowrap"
            style={{ position: 'absolute', top: '57%', left: '31.5%', gap: '1cqi', fontSize: '1.8cqi', zIndex: 4 }}
          >
            <MapPin style={{ width: '2cqi', height: '2cqi' }} />
            <span>สำนักงานเขต :</span>
            <span className="font-semibold">{member.zone || member.branch_name}</span>
          </div>
          <div
            className="flex items-center font-bold text-[#003366] whitespace-nowrap"
            style={{ position: 'absolute', top: '61.4%', left: '31.5%', gap: '1cqi', fontSize: '1.8cqi', zIndex: 4 }}
          >
            <Calendar style={{ width: '2cqi', height: '2cqi' }} />
            <span>วันหมดอายุ :</span>
            <span className="font-semibold">1 มกราคม 2569 - 31 ธันวาคม 2569</span>
          </div>

          {/* Navy Ribbon */}
          {!hasCustomBg && (
            <div
              className="flex items-center font-bold text-white"
              style={{
                position: 'absolute',
                top: '67.5%',
                left: '29.5%',
                right: 0,
                height: '7.2%',
                background: '#002D63',
                paddingLeft: '2.4%',
                fontSize: '1.95cqi',
                zIndex: 4,
              }}
            >
              Authorized Social Channels
            </div>
          )}

          {/* Bottom Social Channel Capsules */}
          <div
            className="grid grid-cols-2"
            style={{
              position: 'absolute',
              top: '77%',
              left: '30%',
              right: '3.5%',
              height: '14%',
              gap: '2.5%',
              zIndex: 4,
            }}
          >
            <div
              className="flex items-center overflow-hidden"
              style={{
                background: 'rgba(255,255,255,0.92)',
                borderRadius: '2cqi',
                padding: '0 2cqi 0 1.4cqi',
                gap: '1.5cqi',
              }}
            >
              <div
                className="flex items-center justify-center rounded-full bg-[#1877F2] text-white font-bold shrink-0"
                style={{ width: '4.6cqi', height: '4.6cqi', fontSize: '2.6cqi' }}
              >
                f
              </div>
              <div className="min-w-0 leading-tight">
                <div className="text-slate-500 font-medium" style={{ fontSize: '1.3cqi' }}>
                  ชื่อช่อง Facebook
                </div>
                <div
                  className="text-[#003366] font-bold whitespace-nowrap overflow-hidden text-ellipsis"
                  style={{ fontSize: '1.7cqi' }}
                >
                  {member.fb_channel || '-'}
                </div>
              </div>
            </div>

            <div
              className="flex items-center overflow-hidden"
              style={{
                background: 'rgba(255,255,255,0.92)',
                borderRadius: '2cqi',
                padding: '0 2cqi 0 1.4cqi',
                gap: '1.5cqi',
              }}
            >
              <div
                className="flex items-center justify-center rounded-full bg-slate-900 text-white font-bold shrink-0"
                style={{ width: '4.6cqi', height: '4.6cqi', fontSize: '1.9cqi' }}
              >
                TT
              </div>
              <div className="min-w-0 leading-tight">
                <div className="text-slate-500 font-medium" style={{ fontSize: '1.3cqi' }}>
                  ชื่อช่อง TikTok
                </div>
                <div
                  className="text-[#003366] font-bold whitespace-nowrap overflow-hidden text-ellipsis"
                  style={{ fontSize: '1.7cqi' }}
                >
                  {member.tiktok_channel || '-'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quiet Unboxed Footer Metadata */}
      {showFooter && (
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className={prog.isActivated ? 'font-semibold text-emerald-700' : 'font-medium text-amber-700'}>
              {prog.isActivated ? 'ผ่านเกณฑ์ Active เดือนนี้' : 'กำลังสะสมกิจกรรม'}
            </span>
            <span className="text-slate-600 tabular-nums font-mono text-[11px]">
              Post {prog.post}/{criteria.min_post} · Clip {prog.clip}/{criteria.min_clip} · Live {prog.live}/{criteria.min_live}
            </span>
          </div>
          {member.card_tagline && (
            <p className="text-slate-500 truncate">{member.card_tagline}</p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-100 text-[11px]">
            <span className="text-slate-500">
              Live ถัดไป: <span className="font-medium text-slate-800">{nextLive ? `${nextLive.activity_date} (${nextLive.activity_time} น.)` : 'ยังไม่มีนัดหมาย'}</span>
            </span>
            {showSalesAmount ? (
              <span className="font-semibold text-[#F68B1F] tabular-nums font-mono">
                ยอด Social {formatTHB(socialSalesAmount)} ฿
              </span>
            ) : (
              <span className="text-slate-400 inline-flex items-center gap-1">
                <Lock className="h-3 w-3" /> ยอดขายซ่อนตามสิทธิ์
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
