export function meta() {
  return [{ title: "The program — Sprout" }];
}

export default function ProgramRoute() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#f8f7ef] px-6 text-center font-['Archivo',sans-serif] text-[#223b2a]">
      <p className="text-[13px] font-semibold text-[#53713b]">Coming soon</p>
      <h1 className="font-['Newsreader',serif] text-[44px] font-medium leading-[1.1] tracking-[-0.02em]">
        The program is on its way.
      </h1>
      <p className="max-w-[46ch] text-[17px] leading-[27px] text-[#4d6051]">
        We are still validating the framework with clinicians. Get in touch to
        hear when families can start.
      </p>
      <a
        href="/"
        className="text-sm font-semibold underline-offset-4 hover:underline"
      >
        Back to Sprout
      </a>
    </main>
  );
}
