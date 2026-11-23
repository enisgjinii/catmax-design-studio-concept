import type { Metadata } from "next";
import { ConfiguratorApp } from "@/components/configurator/ConfiguratorApp";

export const metadata: Metadata = {
  title: "Design your enclosure",
  description: "Configure a cat enclosure in 3D: size, position, finish, access and accessories. Independent concept by ANEN Builds.",
};

export default function ConfiguratorPage() {
  return <ConfiguratorApp />;
}
