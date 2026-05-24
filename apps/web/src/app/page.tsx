import { Suspense } from "react";

import { LandingScreen } from "@/features/landing/landing-screen";

export default function LandingPage() {
  return <Suspense><LandingScreen /></Suspense>;
}
