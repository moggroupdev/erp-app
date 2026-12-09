"use client";

import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { TrendingUp } from "lucide-react";
import { localeDirections } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/hooks";
import { formatCompactNumber } from "@/lib/helpers/format-compact-number";
import type { SalesContractsSummaryByMonth } from "@/types/reports";
import ReportCard from "../../components/report-card";
import { reportTheme } from "../../components/report-theme";

function formatMonthLabel(month: string, locale: string): string {
  const match = month.match(/^(\d{4})-(\d{2})$/);
  if (!match) return month;
  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const date = new Date(Date.UTC(year, monthIndex, 1));
  return date.toLocaleDateString(locale === "ar" ? "ar-EG" : "en-US", {
    year: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export default function MonthlyChart({ data }: { data: SalesContractsSummaryByMonth[] }) {
  const { locale, translate } = useI18n();
  const dir = localeDirections[locale];
  const isRtl = dir === "rtl";

  if (data.length === 0) {
    return (
      <ReportCard
        title={translate("Monthly Trend", "الاتجاه الشهري")}
        description={translate(
          "Contract review count and amount by created month.",
          "عدد مراجعات العقود والمبلغ حسب شهر الإنشاء.",
        )}
        icon={TrendingUp}
        accent="teal"
      >
        <p className="py-10 text-center text-sm text-gray-500">{translate("No data available", "لا توجد بيانات")}</p>
      </ReportCard>
    );
  }

  const chartData = data.map((row) => ({
    name: formatMonthLabel(row.month, locale),
    contracts: row.contractCount,
    amount: row.totalAmount,
  }));

  return (
    <ReportCard
      title={translate("Monthly Trend", "الاتجاه الشهري")}
      description={translate(
        "Contract review count and amount by created month.",
        "عدد مراجعات العقود والمبلغ حسب شهر الإنشاء.",
      )}
      icon={TrendingUp}
      accent="teal"
    >
      <div className="h-72 w-full" dir={dir}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} style={{ direction: "ltr" }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} reversed={isRtl} />
            <YAxis
              yAxisId="left"
              tick={{ fontSize: 11 }}
              orientation={isRtl ? "right" : "left"}
              tickFormatter={(value) => formatCompactNumber(Number(value))}
              width={48}
            />
            <YAxis
              yAxisId="right"
              tick={{ fontSize: 11 }}
              orientation={isRtl ? "left" : "right"}
              tickFormatter={(value) => formatCompactNumber(Number(value))}
              width={56}
            />
            <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #e5e7eb", direction: dir }} />
            <Legend />
            <Line
              yAxisId="left"
              type="monotone"
              dataKey="contracts"
              name={translate("Contract Reviews", "مراجعات العقود")}
              stroke={reportTheme.chart.contracts}
              strokeWidth={2}
              dot={{ r: 4, fill: reportTheme.chart.contracts }}
              activeDot={{ r: 6 }}
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="amount"
              name={translate("Amount", "المبلغ")}
              stroke={reportTheme.chart.amount}
              strokeWidth={2}
              dot={{ r: 4, fill: reportTheme.chart.amount }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </ReportCard>
  );
}
