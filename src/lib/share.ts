export type ShareResult = "shared" | "downloaded" | "copied" | "cancelled"

async function toBlob(dataUrl: string) {
  return (await fetch(dataUrl)).blob()
}

export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Shares a file through the OS sheet when possible, otherwise downloads it (or copies the text). */
export async function shareImage(opts: {
  dataUrl?: string
  blob?: Blob
  filename: string
  title: string
  text: string
}): Promise<ShareResult> {
  const blob = opts.blob ?? (opts.dataUrl ? await toBlob(opts.dataUrl) : undefined)
  const file = blob ? new File([blob], opts.filename, { type: blob.type }) : undefined
  try {
    if (file && navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: opts.title, text: opts.text })
      return "shared"
    }
    if (!file && navigator.share) {
      await navigator.share({ title: opts.title, text: opts.text })
      return "shared"
    }
  } catch (err) {
    if ((err as DOMException).name === "AbortError") return "cancelled"
  }
  if (blob) {
    download(blob, opts.filename)
    return "downloaded"
  }
  await navigator.clipboard?.writeText(opts.text)
  return "copied"
}
