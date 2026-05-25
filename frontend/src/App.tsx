import { useState, useEffect } from "react";
import { useAccount, useReadContract, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { formatDistanceToNow, shortAddr } from "./utils";

const ADDR = import.meta.env.VITE_CONTRACT_ADDRESS as `0x${string}`;
const ABI = [
  { name: "createRing", type: "function", stateMutability: "nonpayable", inputs: [{ name: "pact", type: "string" }, { name: "category", type: "string" }, { name: "maxMembers", type: "uint256" }], outputs: [{ name: "", type: "uint256" }] },
  { name: "sign", type: "function", stateMutability: "nonpayable", inputs: [{ name: "ringId", type: "uint256" }], outputs: [] },
  { name: "dissolve", type: "function", stateMutability: "nonpayable", inputs: [{ name: "ringId", type: "uint256" }], outputs: [] },
  { name: "getRing", type: "function", stateMutability: "view", inputs: [{ name: "id", type: "uint256" }], outputs: [{ name: "", type: "tuple", components: [{ name: "creator", type: "address" }, { name: "pact", type: "string" }, { name: "category", type: "string" }, { name: "maxMembers", type: "uint256" }, { name: "signedCount", type: "uint256" }, { name: "dissolved", type: "bool" }, { name: "createdAt", type: "uint256" }] }] },
  { name: "getSigners", type: "function", stateMutability: "view", inputs: [{ name: "ringId", type: "uint256" }], outputs: [{ name: "", type: "address[]" }] },
  { name: "getMyRings", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256[]" }] },
  { name: "hasSigned", type: "function", stateMutability: "view", inputs: [{ name: "", type: "uint256" }, { name: "", type: "address" }], outputs: [{ name: "", type: "bool" }] },
  { name: "totalRings", type: "function", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },
] as const;

const ACCENT = "#e879f9";
const CATEGORIES = ["Friendship", "Business", "Mission", "Family", "Community", "Other"];

export default function App() {
  const { address } = useAccount();
  const [tab, setTab] = useState<"browse" | "create">("browse");
  const [ringId, setRingId] = useState("");
  const [pact, setPact] = useState("");
  const [category, setCategory] = useState("Friendship");
  const [maxMembers, setMaxMembers] = useState(5);
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const { writeContract, isPending } = useWriteContract();
  const { isSuccess } = useWaitForTransactionReceipt({ hash: txHash });
  const { data: total, refetch } = useReadContract({ address: ADDR, abi: ABI, functionName: "totalRings" });
  const { data: myIds, refetch: refetchMy } = useReadContract({ address: ADDR, abi: ABI, functionName: "getMyRings", query: { enabled: !!address } });
  const { data: ringData, refetch: refetchRing } = useReadContract({ address: ADDR, abi: ABI, functionName: "getRing", args: ringId ? [BigInt(ringId)] : undefined, query: { enabled: !!ringId } });
  const { data: signersData } = useReadContract({ address: ADDR, abi: ABI, functionName: "getSigners", args: ringId ? [BigInt(ringId)] : undefined, query: { enabled: !!ringId } });
  const { data: signed } = useReadContract({ address: ADDR, abi: ABI, functionName: "hasSigned", args: ringId && address ? [BigInt(ringId), address] : undefined, query: { enabled: !!ringId && !!address } });

  useEffect(() => { if (isSuccess) { refetch(); refetchMy(); refetchRing(); setPact(""); setTxHash(undefined); } }, [isSuccess]);

  const ring = ringData as any;
  const signers = (signersData as string[]) ?? [];
  const ids = (myIds as bigint[]) ?? [];
  const pct = ring ? Math.round(Number(ring.signedCount) / Number(ring.maxMembers) * 100) : 0;

  return (
    <div style={{ minHeight: "100vh", background: "#080b14" }}>
      <div style={{ maxWidth: 600, margin: "0 auto", padding: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: ACCENT }}>💍 PactRing</div>
            <div style={{ fontSize: 12, color: "#64748b" }}>{total?.toString() ?? "0"} rings formed</div>
          </div>
          <ConnectButton />
        </div>

        <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
          {(["browse", "create"] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: 8, borderRadius: 8, border: "none", cursor: "pointer", background: tab === t ? ACCENT : "#1e293b", color: "#fff", fontWeight: 600, fontSize: 13 }}>
              {t === "browse" ? "Browse Rings" : "Create Ring"}
            </button>
          ))}
        </div>

        {tab === "browse" && (
          <div>
            <input value={ringId} onChange={e => setRingId(e.target.value)} placeholder="Enter ring ID..." type="number" style={{ width: "100%", background: "#1e293b", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 13, boxSizing: "border-box", marginBottom: 12 }} />
            {ring && (
              <div style={{ background: "#1e293b", borderRadius: 12, padding: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 8, background: ACCENT + "22", color: ACCENT }}>{ring.category}</span>
                  <span style={{ fontSize: 11, color: ring.dissolved ? "#ef4444" : "#4ade80" }}>{ring.dissolved ? "💔 Dissolved" : "💍 Active"}</span>
                </div>
                <div style={{ fontSize: 15, color: "#e2e8f0", marginBottom: 10, lineHeight: 1.5, fontStyle: "italic" }}>"{ring.pact}"</div>
                <div style={{ background: "#334155", borderRadius: 4, height: 6, marginBottom: 8 }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: ACCENT, borderRadius: 4 }} />
                </div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 10 }}>
                  {ring.signedCount.toString()} / {ring.maxMembers.toString()} signed • by {shortAddr(ring.creator)} • {formatDistanceToNow(Number(ring.createdAt))}
                </div>
                <div style={{ marginBottom: 10, fontSize: 12, color: "#64748b" }}>
                  Signers: {signers.slice(0, 5).map(s => shortAddr(s)).join(", ")}{signers.length > 5 ? ` +${signers.length - 5} more` : ""}
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  {!signed && !ring.dissolved && address && Number(ring.signedCount) < Number(ring.maxMembers) && (
                    <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "sign", args: [BigInt(ringId)] }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ padding: "7px 14px", background: ACCENT, color: "#fff", border: "none", borderRadius: 6, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>Sign the Ring</button>
                  )}
                  {signed && <span style={{ fontSize: 12, color: "#4ade80" }}>✅ You signed</span>}
                  {ring.creator === address && !ring.dissolved && (
                    <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "dissolve", args: [BigInt(ringId)] }, { onSuccess: h => setTxHash(h) })} disabled={isPending} style={{ padding: "7px 14px", background: "#ef444422", color: "#ef4444", border: "1px solid #ef444444", borderRadius: 6, cursor: "pointer", fontSize: 12 }}>Dissolve</button>
                  )}
                </div>
              </div>
            )}
            {ids.length > 0 && <div style={{ marginTop: 16, color: "#94a3b8", fontSize: 13 }}>Your rings: {ids.map(id => <button key={id.toString()} onClick={() => setRingId(id.toString())} style={{ margin: "0 4px", padding: "2px 8px", background: ACCENT + "22", color: ACCENT, border: "none", borderRadius: 4, cursor: "pointer", fontSize: 12 }}>#{id.toString()}</button>)}</div>}
          </div>
        )}

        {tab === "create" && (
          <div style={{ background: "#1e293b", borderRadius: 12, padding: 20 }}>
            {!address ? <div style={{ textAlign: "center", color: "#64748b", padding: 24 }}>Connect wallet first</div> : (
              <>
                <div style={{ marginBottom: 10 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 6 }}>Category</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {CATEGORIES.map(c => <button key={c} onClick={() => setCategory(c)} style={{ padding: "5px 10px", borderRadius: 14, border: "none", background: category === c ? ACCENT : "#334155", color: "#fff", cursor: "pointer", fontSize: 11, fontWeight: category === c ? 700 : 400 }}>{c}</button>)}
                  </div>
                </div>
                <textarea value={pact} onChange={e => setPact(e.target.value)} placeholder="The pact all members agree to..." rows={3} style={{ width: "100%", background: "#0f172a", border: "1px solid #334155", borderRadius: 8, padding: "10px 12px", color: "#e2e8f0", fontSize: 14, resize: "vertical", boxSizing: "border-box", marginBottom: 12 }} />
                <div style={{ marginBottom: 18 }}>
                  <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>Max members: <span style={{ color: ACCENT }}>{maxMembers}</span></div>
                  <input type="range" min={2} max={20} value={maxMembers} onChange={e => setMaxMembers(Number(e.target.value))} style={{ width: "100%", accentColor: ACCENT }} />
                </div>
                <button onClick={() => writeContract({ address: ADDR, abi: ABI, functionName: "createRing", args: [pact, category, BigInt(maxMembers)] }, { onSuccess: h => setTxHash(h) })} disabled={!pact || isPending} style={{ width: "100%", padding: 12, background: pact ? ACCENT : "#334155", color: "#fff", border: "none", borderRadius: 8, cursor: pact ? "pointer" : "not-allowed", fontWeight: 700, fontSize: 15 }}>
                  {isPending ? "Creating..." : isSuccess ? "✅ Ring Created!" : "💍 Create Ring"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
