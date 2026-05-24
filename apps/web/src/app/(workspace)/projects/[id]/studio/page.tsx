import { Suspense } from "react";

import { StudioScreen } from "@/features/studio/studio-screen";

export default function StudioPage() {
  return (
    <Suspense>
      <StudioScreen />
    </Suspense>
  );
}
