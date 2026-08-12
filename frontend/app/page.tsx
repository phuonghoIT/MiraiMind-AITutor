"use client";

import { useEffect } from "react";
import { redirect, useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    const token =
      localStorage.getItem("access_token") ||
      sessionStorage.getItem("access_token");
    if (!token) {
      router.push("/login");
    } else {
      router.push("/chat");
    }
  }, [router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="animate-spin h-8 w-8 border-4 border-sky-500 border-t-transparent rounded-full" />
    </div>
  );
}
