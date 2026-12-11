import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "@/index.css"
import { Toaster } from "@/components/ui/sonner"
import { PlayApp } from "@/live/play"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PlayApp />
    <Toaster position="top-center" />
  </StrictMode>,
)
