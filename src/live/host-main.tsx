import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "@/index.css"
import { Toaster } from "@/components/ui/sonner"
import { HostApp } from "@/live/host"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <HostApp />
    <Toaster position="top-center" />
  </StrictMode>,
)
