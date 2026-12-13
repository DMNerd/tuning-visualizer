import type { ComponentType } from "react";
import * as ReactQrCodeModule from "react-qr-code";
import type { QRCodeProps } from "react-qr-code";

type QrComponent = ComponentType<QRCodeProps>;

function resolveQrComponent(candidate: unknown): QrComponent | null {
  let current: unknown = candidate;

  // Handle nested transpiled default wrappers (`{ default: { default: fn } }`).
  for (let i = 0; i < 3; i += 1) {
    if (
      current &&
      typeof current === "object" &&
      "default" in current &&
      current.default
    ) {
      current = current.default;
      continue;
    }
    break;
  }

  if (typeof current === "function") {
    return current as QrComponent;
  }

  if (current && typeof current === "object" && "$$typeof" in current) {
    return current as QrComponent;
  }

  return null;
}

const QRCodeComponent =
  resolveQrComponent(ReactQrCodeModule?.default) ||
  resolveQrComponent(ReactQrCodeModule?.QRCode) ||
  resolveQrComponent(ReactQrCodeModule);

export interface ShareQrCodeProps {
  value: string;
  size?: number;
}

// Thin adapter so share UI does not couple to the QR dependency's API details.
export default function ShareQrCode({ value, size = 160 }: ShareQrCodeProps) {
  if (typeof value !== "string" || value.length === 0) {
    return null;
  }

  if (!QRCodeComponent) {
    return null;
  }

  return <QRCodeComponent value={value} size={size} />;
}
