import Image from "next/image";
import Link from "next/link";

export default function ReportNotFound() {
  return (
    <div className="min-h-screen bg-[#0B0C0E] text-zinc-100 flex flex-col">
      <header className="border-b border-white/[0.07] bg-[#0B0C0E]">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Image
              src="/burnaudit-logo.png"
              alt="BurnAudit logo"
              width={28}
              height={28}
              priority
              className="h-7 w-7 shrink-0 rounded-md"
            />
            <span className="text-base font-semibold tracking-tight text-white">
              BurnAudit
            </span>
            <span className="text-xs text-zinc-500">by Meterline</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto flex max-w-lg flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <div className="w-full rounded-lg border border-white/[0.07] bg-[#121417] p-6 space-y-3">
          <h1 className="text-lg font-semibold text-white">
            Audit report not found
          </h1>
          <p className="text-sm text-zinc-400">
            This report link may be invalid, expired, or persistence is not
            configured in this environment.
          </p>
          <div className="pt-2">
            <Link
              href="/"
              className="inline-block rounded-md bg-emerald-400 px-4 py-2 text-sm font-medium text-zinc-950 transition-colors hover:bg-emerald-300"
            >
              Run your own audit
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
