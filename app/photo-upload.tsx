"use client";
import { UserRound } from "lucide-react";
import { useRef, useState } from "react";

export default function PhotoUpload({ value, onChange }: { value?: string; onChange: (photo?: string) => void }) {
  const picker = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function upload(file?: File) {
    if (!file) return;
    setError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) { setError("请选择 8 MB 以内的 JPG、PNG 或 WebP 照片。"); return; }
    setBusy(true);
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const scale = Math.min(1, 600 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale)); canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d"); if (!ctx) throw new Error();
      ctx.fillStyle = "white"; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const photo = canvas.toDataURL("image/jpeg", .85);
      if (photo.length > 500000) throw new Error();
      onChange(photo);
    } catch { setError("照片读取失败，请换一张较小的图片重试。"); }
    finally { URL.revokeObjectURL(url); setBusy(false); }
  }
  return <div className="photo-upload field-wide">
    <div className="photo-frame">
      {value ? <img src={value} alt="当前证件照" /> : <UserRound size={28} strokeWidth={1.5} aria-hidden="true" />}
    </div>
    <div>
      <strong>证件照<span>（选填）</span></strong>
      <p>JPG、PNG 或 WebP，最大 8 MB</p>
      <div className="photo-actions">
        <input ref={picker} hidden type="file" accept="image/jpeg,image/png,image/webp" disabled={busy}
          onChange={event => { void upload(event.target.files?.[0]); event.target.value = ""; }} />
        <button type="button" className="btn btn-outline" disabled={busy} onClick={() => picker.current?.click()}>
          {busy ? "正在处理…" : value ? "替换照片" : "上传照片"}
        </button>
        {value && <button type="button" className="photo-remove" disabled={busy} onClick={() => {
          setError("");
          onChange();
        }}>移除照片</button>}
      </div>
    </div>
    {error && <p role="alert">{error}</p>}
  </div>;
}
