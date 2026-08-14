"use client";

import dynamic from "next/dynamic";

const UserProvider = dynamic(
  () => import("../_context/UserContext").then((mod) => mod.UserProvider),
  { ssr: false }
);

export default function Client({ children }: { children: React.ReactNode }) {
  return <UserProvider>{children}</UserProvider>;
}
