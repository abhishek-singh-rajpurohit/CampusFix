"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface TimeSeriesPoint {
  date: string;
  reported: number;
  resolved: number;
}

export interface NamedCountPoint {
  name: string;
  count: number;
  avgHours?: number;
}

export default function AnalyticsCharts({
  timeline,
  byCategory,
  byBuilding,
  byDepartment,
}: {
  timeline: TimeSeriesPoint[];
  byCategory: NamedCountPoint[];
  byBuilding: NamedCountPoint[];
  byDepartment: NamedCountPoint[];
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div
        role="img"
        aria-label="Issues reported and resolved over time chart"
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
      >
        <h2 className="mb-4 text-base font-bold text-[var(--text)]">
          Reported vs Resolved Over Time
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={timeline}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--text-secondary)" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--text-secondary)" }} />
              <Tooltip />
              <Legend />
              <Line
                type="monotone"
                dataKey="reported"
                name="Reported"
                stroke="#047857"
                strokeWidth={2.5}
              />
              <Line
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#1D4ED8"
                strokeWidth={2.5}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div
        role="img"
        aria-label="Issue category distribution chart"
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
      >
        <h2 className="mb-4 text-base font-bold text-[var(--text)]">
          Category Distribution
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byCategory}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: "var(--text-secondary)" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--text-secondary)" }} />
              <Tooltip />
              <Bar dataKey="count" name="Issues" fill="#047857" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div
        role="img"
        aria-label="Building-wise issue distribution chart"
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
      >
        <h2 className="mb-4 text-base font-bold text-[var(--text)]">
          Building-Wise Distribution
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byBuilding}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: "var(--text-secondary)" }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--text-secondary)" }} />
              <Tooltip />
              <Bar dataKey="count" name="Issues" fill="#10B981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div
        role="img"
        aria-label="Department average resolution time chart"
        className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5"
      >
        <h2 className="mb-4 text-base font-bold text-[var(--text)]">
          Department Avg. Resolution Time (hrs)
        </h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byDepartment}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: "var(--text-secondary)" }} />
              <YAxis tick={{ fontSize: 11, fill: "var(--text-secondary)" }} />
              <Tooltip />
              <Bar dataKey="avgHours" name="Avg Hours" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
