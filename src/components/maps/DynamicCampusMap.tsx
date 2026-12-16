"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/primitives";
import type { CampusLeafletMapProps } from "./CampusLeafletMap";

export const DynamicCampusMap = dynamic<CampusLeafletMapProps>(
  () => import("./CampusLeafletMap"),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[420px] w-full rounded-2xl" />,
  }
);
