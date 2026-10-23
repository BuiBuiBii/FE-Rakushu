"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function CuratorRequestDetailRedirect() {
  const params = useParams();
  const router = useRouter();

  useEffect(() => {
    const id = params?.id;
    if (id) {
      router.replace(`/curator/videos/${id}`);
    } else {
      router.replace("/curator/videos");
    }
  }, [params, router]);

  return null;
}
