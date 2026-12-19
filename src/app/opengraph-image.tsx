/* eslint-disable @next/next/no-img-element */
import { ImageResponse } from "next/og";
import { getOgLogoDataUri } from "@/lib/ogLogo";

export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

function FallbackLogoMark() {
  return (
    <div
      style={{
        width: "44px",
        height: "44px",
        borderRadius: "10px",
        backgroundColor: "#181B20",
        border: "1px solid rgba(255,255,255,0.12)",
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "center",
        padding: "9px",
        marginRight: "16px",
      }}
    >
      <div
        style={{
          display: "flex",
          width: "6px",
          height: "14px",
          borderRadius: "3px",
          backgroundColor: "#34D399",
          marginRight: "4px",
        }}
      />
      <div
        style={{
          display: "flex",
          width: "6px",
          height: "24px",
          borderRadius: "3px",
          backgroundColor: "#F59E0B",
          marginRight: "4px",
        }}
      />
      <div
        style={{
          display: "flex",
          width: "6px",
          height: "18px",
          borderRadius: "3px",
          backgroundColor: "#34D399",
        }}
      />
    </div>
  );
}

export default async function DefaultOpenGraphImage() {
  const logoDataUri = await getOgLogoDataUri();

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0B0C0E",
          color: "#F4F4F5",
          padding: "64px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          {logoDataUri ? (
            <img
              src={logoDataUri}
              width={44}
              height={44}
              style={{ borderRadius: 10, objectFit: "contain", marginRight: 16 }}
              alt=""
            />
          ) : (
            <FallbackLogoMark />
          )}

          <div style={{ display: "flex", alignItems: "baseline" }}>
            <span
              style={{
                fontSize: "28px",
                fontWeight: 700,
                color: "#FFFFFF",
                marginRight: "12px",
              }}
            >
              BurnAudit
            </span>
            <span style={{ fontSize: "18px", color: "#71717A" }}>
              by Meterline
            </span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#121417",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "12px",
            padding: "44px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "52px",
              fontWeight: 700,
              color: "#FFFFFF",
            }}
          >
            Deterministic LLM API Cost Audit
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "24px",
              color: "#34D399",
              marginTop: "18px",
            }}
          >
            Model right-sizing · Prompt caching · Batching · 60/40 Routing
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "20px",
              color: "#A1A1AA",
              marginTop: "14px",
            }}
          >
            23 verified models across 6 providers with non-double-counting math.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "16px",
            color: "#71717A",
          }}
        >
          <span>Free multi-line audit · USD / INR / EUR / GBP</span>
          <span>burnaudit.vercel.app</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
