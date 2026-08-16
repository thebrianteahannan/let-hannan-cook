import { HouseNav } from "@/components/HouseNav";

export default function GuestLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="house-nav-pad min-h-[100dvh]">
      {children}
      <HouseNav />
    </div>
  );
}
