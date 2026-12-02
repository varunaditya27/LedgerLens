import { Hero } from "@/components/landing/hero";
import { Proof } from "@/components/landing/proof";
import { Rooms } from "@/components/landing/rooms";
import { Story } from "@/components/landing/story";
import { Twins } from "@/components/landing/twins";

export default function Home() {
  return (
    <main>
      <Hero />
      <Story />
      <Twins />
      <Proof />
      <Rooms />
    </main>
  );
}
