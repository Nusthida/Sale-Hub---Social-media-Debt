import type {
  ActivateCriteria,
  ActivateProgress,
  SalesEntry,
  SalesMatrixStats,
  SocialActivity,
} from '../types/models';

export const THAI_MONTHS = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
];

export const THAI_MONTHS_FULL = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];

export function formatTHB(value: number | undefined | null): string {
  return Math.round(Number(value || 0)).toLocaleString('th-TH');
}

export function formatNowTimestamp(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

export function getTodayISO(): string {
  return new Date().toISOString().split('T')[0];
}

export function emptyStats(): SalesMatrixStats {
  return {
    totalAmount: 0,
    debtTotal: 0,
    socialTotal: 0,
    debtSocial: 0,
    debtNormal: 0,
    nonDebtSocial: 0,
    nonDebtNormal: 0,
    referGrossAmount: 0,
    referSplitGiven: 0,
    referSplitReceived: 0,
    netCreditAmount: 0,
    totalCases: 0,
    totalAgents: 0,
    itemCount: 0,
    byPlatform: { 'TikTok Live': 0, 'TikTok Clip': 0, Facebook: 0 },
    debtByProduct: {},
    byProduct: {},
    byMonth: Array(12).fill(0),
  };
}

/**
 * Computes non-duplicated total sales (100% project/team view)
 * and Refer 50:50 summary.
 */
export function calcSalesStats(entries: SalesEntry[]): SalesMatrixStats {
  const stats = emptyStats();

  for (const entry of entries) {
    if (entry.status === 'ยกเลิก') continue;
    stats.totalAgents += Number(entry.agent_count) || 0;
    const mIdx = Math.max(0, Math.min(11, (Number(entry.target_month) || 1) - 1));

    for (const item of entry.items) {
      const amt = Number(item.amount) || 0;
      const qty = Number(item.qty) || 0;

      stats.totalAmount += amt;
      stats.totalCases += qty;
      stats.itemCount += 1;
      stats.byMonth[mIdx] += amt;
      stats.byProduct[item.product_code] = (stats.byProduct[item.product_code] || 0) + amt;

      if (item.is_debt) {
        stats.debtTotal += amt;
        stats.debtByProduct[item.product_code] = (stats.debtByProduct[item.product_code] || 0) + amt;
      }

      if (item.is_social) {
        stats.socialTotal += amt;
        if (item.platform && stats.byPlatform[item.platform] !== undefined) {
          stats.byPlatform[item.platform] += amt;
        }
      }

      if (item.is_debt && item.is_social) stats.debtSocial += amt;
      else if (item.is_debt && !item.is_social) stats.debtNormal += amt;
      else if (!item.is_debt && item.is_social) stats.nonDebtSocial += amt;
      else stats.nonDebtNormal += amt;

      if (item.is_refer) {
        stats.referGrossAmount += amt;
        stats.referSplitGiven += amt * 0.5;
      }
    }
  }

  stats.netCreditAmount = stats.totalAmount;
  return stats;
}

/**
 * Computes personal credit stats for an employee including 50:50 Refer splits:
 * - Own non-refer item: 100% credit
 * - Own refer item: 50% credit (50% shared to referrer)
 * - Other's refer item naming this employee: +50% received credit
 */
export function calcEmployeeCreditStats(empId: string, allEntries: SalesEntry[]): SalesMatrixStats {
  const stats = emptyStats();

  for (const entry of allEntries) {
    if (entry.status === 'ยกเลิก') continue;
    const isOwner = entry.emp_id === empId;
    if (isOwner) {
      stats.totalAgents += Number(entry.agent_count) || 0;
    }
    const mIdx = Math.max(0, Math.min(11, (Number(entry.target_month) || 1) - 1));

    for (const item of entry.items) {
      const amt = Number(item.amount) || 0;
      const qty = Number(item.qty) || 0;
      const isReferrer = item.is_refer && item.referrer_emp_id === empId && !isOwner;

      if (isOwner) {
        const creditAmt = item.is_refer ? amt * 0.5 : amt;
        stats.totalAmount += amt;
        stats.netCreditAmount += creditAmt;
        stats.totalCases += qty;
        stats.itemCount += 1;
        stats.byMonth[mIdx] += creditAmt;
        stats.byProduct[item.product_code] = (stats.byProduct[item.product_code] || 0) + creditAmt;

        if (item.is_debt) {
          stats.debtTotal += creditAmt;
          stats.debtByProduct[item.product_code] = (stats.debtByProduct[item.product_code] || 0) + creditAmt;
        }
        if (item.is_social) {
          stats.socialTotal += creditAmt;
          if (item.platform && stats.byPlatform[item.platform] !== undefined) {
            stats.byPlatform[item.platform] += creditAmt;
          }
        }
        if (item.is_debt && item.is_social) stats.debtSocial += creditAmt;
        else if (item.is_debt && !item.is_social) stats.debtNormal += creditAmt;
        else if (!item.is_debt && item.is_social) stats.nonDebtSocial += creditAmt;
        else stats.nonDebtNormal += creditAmt;

        if (item.is_refer) {
          stats.referGrossAmount += amt;
          stats.referSplitGiven += amt * 0.5;
        }
      } else if (isReferrer) {
        const share = amt * 0.5;
        stats.referSplitReceived += share;
        stats.netCreditAmount += share;
        stats.byMonth[mIdx] += share;
        stats.byProduct[item.product_code] = (stats.byProduct[item.product_code] || 0) + share;
        if (item.is_debt) {
          stats.debtTotal += share;
          stats.debtByProduct[item.product_code] = (stats.debtByProduct[item.product_code] || 0) + share;
        }
      }
    }
  }

  return stats;
}

export function getActivateProgress(
  empId: string,
  activities: SocialActivity[],
  criteria: ActivateCriteria,
): ActivateProgress {
  const acts = activities.filter(
    (a) =>
      a.emp_id === empId &&
      a.period_month === criteria.period_month &&
      a.activity_status === 'ทำแล้ว' &&
      a.review_status === 'ผ่าน',
  );
  const post = acts.filter((a) => a.activity_type === 'Post').length;
  const clip = acts.filter((a) => a.activity_type === 'Clip').length;
  const live = acts.filter((a) => a.activity_type === 'Live').length;
  const isActivated =
    post >= criteria.min_post && clip >= criteria.min_clip && live >= criteria.min_live;
  return { post, clip, live, isActivated };
}
