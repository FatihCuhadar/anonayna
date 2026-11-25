import type { BlindSpotRow } from "../unlock";

export type CardFormat = "story" | "x";
export const CARD_SIZE: Record<CardFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  x: { width: 1200, height: 630 },
};

const BG = "linear-gradient(160deg, #1b1035 0%, #3b1c6e 45%, #b8327a 100%)";
const ACCENT = "#ffd166";

export interface ResultCardProps {
  format: CardFormat;
  themeTitle: string;
  archetypeName: string;
  tagline: string;
  claims: string[];
}

export function ResultCard({ format, themeTitle, archetypeName, tagline, claims }: ResultCardProps) {
  const story = format === "story";
  return (
    <div
      style={{
        width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
        background: BG, color: "white", fontFamily: "DejaVu", padding: story ? 90 : 56,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", fontSize: story ? 52 : 34, fontWeight: 700 }}>AnonAyna</div>
        <div style={{ display: "flex", fontSize: story ? 30 : 22, opacity: 0.8 }}>{themeTitle}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: story ? 44 : 28, opacity: 0.85 }}>Ben kendimi şöyle görüyorum:</div>
        <div style={{ display: "flex", fontSize: story ? 120 : 76, fontWeight: 700, color: ACCENT, lineHeight: 1.05, marginTop: 16 }}>
          {archetypeName}
        </div>
        <div style={{ display: "flex", fontSize: story ? 46 : 30, marginTop: 20 }}>{tagline}</div>
        {story && (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 70 }}>
            {claims.map((c) => (
              <div key={c} style={{ display: "flex", fontSize: 38, marginTop: 22, padding: "22px 30px", borderRadius: 24, background: "rgba(255,255,255,0.12)" }}>
                “{c}”
              </div>
            ))}
          </div>
        )}
      </div>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", fontSize: story ? 48 : 32, fontWeight: 700 }}>Sence doğru mu? Anonim puanla.</div>
        <div style={{ display: "flex", fontSize: story ? 30 : 20, opacity: 0.75, marginTop: 10 }}>
          Kim yazdı asla gösterilmez · 18+
        </div>
      </div>
    </div>
  );
}

export interface CompareCardProps {
  format: CardFormat;
  selfArchetype: string;
  friendsArchetype: string;
  sameArchetype: boolean;
  biggestGap: BlindSpotRow | null;
  responseCount: number;
}

export function CompareCard({ format, selfArchetype, friendsArchetype, sameArchetype, biggestGap, responseCount }: CompareCardProps) {
  const story = format === "story";
  return (
    <div
      style={{
        width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between",
        background: BG, color: "white", fontFamily: "DejaVu", padding: story ? 90 : 56,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ display: "flex", fontSize: story ? 52 : 34, fontWeight: 700 }}>AnonAyna</div>
        <div style={{ display: "flex", fontSize: story ? 30 : 22, opacity: 0.8 }}>{responseCount} arkadaş yanıtladı</div>
      </div>
      {story ? (
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 44, opacity: 0.85 }}>Ben kendimi</div>
          <div style={{ display: "flex", fontSize: 96, fontWeight: 700, color: ACCENT, lineHeight: 1.1 }}>{selfArchetype}</div>
          <div style={{ display: "flex", fontSize: 44, opacity: 0.85 }}>sandım.</div>
          <div style={{ display: "flex", fontSize: 44, opacity: 0.85, marginTop: 80 }}>Arkadaşlarım</div>
          <div style={{ display: "flex", fontSize: 96, fontWeight: 700, color: "#7ef0c7", lineHeight: 1.1 }}>{friendsArchetype}</div>
          <div style={{ display: "flex", fontSize: 44, opacity: 0.85 }}>{sameArchetype ? "dedi. Aynı fikirdeyiz!" : "dedi."}</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "row" }}>
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", fontSize: 28, opacity: 0.85 }}>Ben kendimi</div>
            <div style={{ display: "flex", fontSize: 56, fontWeight: 700, color: ACCENT }}>{selfArchetype}</div>
            <div style={{ display: "flex", fontSize: 28, opacity: 0.85 }}>sandım.</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, marginLeft: 40 }}>
            <div style={{ display: "flex", fontSize: 28, opacity: 0.85 }}>Arkadaşlarım</div>
            <div style={{ display: "flex", fontSize: 56, fontWeight: 700, color: "#7ef0c7" }}>{friendsArchetype}</div>
            <div style={{ display: "flex", fontSize: 28, opacity: 0.85 }}>{sameArchetype ? "dedi. Aynı fikirdeyiz!" : "dedi."}</div>
          </div>
        </div>
      )}
      {biggestGap ? (
        <div style={{ display: "flex", flexDirection: "column", padding: story ? "36px 40px" : "20px 28px", borderRadius: 28, background: "rgba(0,0,0,0.25)" }}>
          <div style={{ display: "flex", fontSize: story ? 32 : 20, opacity: 0.8 }}>En büyük kör nokta</div>
          <div style={{ display: "flex", fontSize: story ? 42 : 26, fontWeight: 700, marginTop: 8 }}>“{biggestGap.claim}”</div>
          <div style={{ display: "flex", fontSize: story ? 36 : 22, marginTop: 8 }}>
            Ben: {biggestGap.self}/5 · Çevrem: {biggestGap.friends}/5
          </div>
        </div>
      ) : (
        <div style={{ display: "flex" }} />
      )}
    </div>
  );
}
