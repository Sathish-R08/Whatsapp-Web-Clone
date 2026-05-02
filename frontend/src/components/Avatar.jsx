/** @param {{ className?: string; name: string }} props */
export function Avatar({ name, className = "" }) {
  const letter = name?.trim()?.[0]?.toUpperCase() ?? "?";
  return (
    <div
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#6b7c85] text-sm font-semibold text-white ${className}`}
    >
      {letter}
    </div>
  );
}
