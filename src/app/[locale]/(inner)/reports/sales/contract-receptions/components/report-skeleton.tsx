"use client";

import { Skeleton } from "@mantine/core";

const GROUP_COLUMN_COUNTS = [5, 4, 4, 4, 2] as const;
const COLUMN_COUNT = GROUP_COLUMN_COUNTS.reduce((sum, count) => sum + count, 0);
const BODY_ROWS = 16;

function columnWidthRem(index: number) {
  if (index === 0) return 6;
  if (index === 1) return 14;
  return 5;
}

function groupWidthRem(startIndex: number, count: number) {
  return Array.from({ length: count }, (_, offset) => columnWidthRem(startIndex + offset)).reduce(
    (sum, width) => sum + width,
    0,
  );
}

export default function ReportSkeleton() {
  let groupStart = 0;

  return (
    <section className="overflow-hidden rounded-3xl bg-white">
      <div className="flex items-center justify-end px-5 py-3">
        <Skeleton height={12} width={72} radius="md" />
      </div>
      <div className="max-h-[70vh] overflow-hidden">
        <div className="min-w-max">
          <div className="flex bg-gray-50">
            {GROUP_COLUMN_COUNTS.map((count, index) => {
              const width = groupWidthRem(groupStart, count);
              groupStart += count;
              return (
                <div
                  key={index}
                  className="flex h-12 items-center justify-center border-e border-b border-gray-200 px-3"
                  style={{ width: `${width}rem`, minWidth: `${width}rem` }}
                >
                  <Skeleton height={12} width="55%" radius="md" />
                </div>
              );
            })}
          </div>

          <div className="flex bg-gray-50">
            {Array.from({ length: COLUMN_COUNT }).map((_, index) => (
              <div
                key={index}
                className="flex h-12 items-center justify-center border-e border-b border-gray-200 px-2"
                style={{ width: `${columnWidthRem(index)}rem`, minWidth: `${columnWidthRem(index)}rem` }}
              >
                <Skeleton height={12} width={index === 1 ? "70%" : "55%"} radius="md" />
              </div>
            ))}
          </div>

          {Array.from({ length: BODY_ROWS }).map((_, row) => (
            <div key={row} className="flex bg-white">
              {Array.from({ length: COLUMN_COUNT }).map((_, index) => (
                <div
                  key={index}
                  className={`flex h-10 items-center border-e border-b border-gray-200 px-2 ${
                    index === 1 ? "justify-start" : "justify-center"
                  }`}
                  style={{ width: `${columnWidthRem(index)}rem`, minWidth: `${columnWidthRem(index)}rem` }}
                >
                  <Skeleton height={12} width={index === 1 ? "80%" : "45%"} radius="md" />
                </div>
              ))}
            </div>
          ))}

          <div className="flex bg-gray-200">
            {Array.from({ length: COLUMN_COUNT }).map((_, index) => (
              <div
                key={index}
                className="flex h-12 items-center justify-center border-e border-gray-300 bg-gray-200 px-2"
                style={{ width: `${columnWidthRem(index)}rem`, minWidth: `${columnWidthRem(index)}rem` }}
              >
                <Skeleton height={12} width={index === 0 ? "50%" : "40%"} radius="md" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
