"use client";

import { useRef, useState } from "react";
import { ImageIcon, Upload } from "lucide-react";
import { ofProperty, uid, update, type PhotoItem } from "@/lib/app-store";
import { btnGold, cn, panel } from "@/lib/ui";
import { Empty, Tabs } from "../../kit";
import { tidy } from "../../steps/report-personal";
import { shrinkImage } from "../../steps/required-steps";
import { ConfirmDelete, RowActions, type SectionProps } from "./shared";

type Album = NonNullable<PhotoItem["album"]>;
/** Photos added before albums existed belong to Annual. */
const albumOf = (x: PhotoItem): Album => x.album ?? "Annual";

export function Gallery({ s, p, pid }: SectionProps) {
  const [album, setAlbum] = useState<Album>("Annual");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const all = ofProperty(s.photos, pid);
  const photos = all.filter((x) => albumOf(x) === album);

  async function add(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    const added: PhotoItem[] = [];
    for (const f of files) added.push({ id: uid(), name: f.name, src: await shrinkImage(f), album, propertyId: pid });
    update((st) => ({ photos: [...st.photos, ...added] }));
    setBusy(false);
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className={cn(panel, "flex flex-wrap items-center justify-between gap-3 p-4")}>
        <h2 className="flex items-center gap-2 text-sm font-semibold">
          <ImageIcon aria-hidden="true" className="size-4 text-gold" /> Picture albums · {tidy(p.street)}
        </h2>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-label="Choose pictures"
          onChange={(e) => {
            void add(Array.from(e.target.files ?? []));
            e.target.value = "";
          }}
        />
        <button type="button" className={btnGold("sm")} disabled={busy} onClick={() => fileRef.current?.click()}>
          <Upload aria-hidden="true" className="size-3.5" /> {busy ? "Adding pictures…" : "Add pictures"}
        </button>
      </div>

      <Tabs label="Album" value={album} onChange={setAlbum} options={(["Annual", "Maintenance"] as const).map((a) => ({ id: a, label: a, count: all.filter((x) => albumOf(x) === a).length }))} />

      {photos.length ? (
        <section aria-label={`${album} album`} className={panel}>
          <div className="border-b border-line px-5 py-3">
            <h3 className="font-display text-lg">{album === "Annual" ? "Annual pictures" : "Maintenance pictures"}</h3>
            <p className="text-xs text-muted">
              {photos.length} {photos.length === 1 ? "picture" : "pictures"}
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-4 p-5 sm:grid-cols-3 lg:grid-cols-4">
            {photos.map((ph) => (
              <li key={ph.id}>
                <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-line bg-card">
                  {ph.src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={ph.src} alt={ph.name} className={cn("size-full", ph.sample ? "object-contain p-3" : "object-cover")} />
                  ) : (
                    <ImageIcon aria-hidden="true" className="size-8 text-rule" />
                  )}
                </div>
                {deleting === ph.id ? (
                  <div className="mt-2">
                    <ConfirmDelete
                      what="picture"
                      onNo={() => setDeleting(null)}
                      onYes={() => {
                        update((st) => ({ photos: st.photos.filter((x) => x.id !== ph.id) }));
                        setDeleting(null);
                      }}
                    />
                  </div>
                ) : (
                  <div className="mt-1 flex items-center justify-between gap-1">
                    <p className="min-w-0 truncate text-xs text-muted">{ph.name}</p>
                    <RowActions name={ph.name} onDelete={() => setDeleting(ph.id)} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <Empty icon={ImageIcon} title={`No ${album.toLowerCase()} pictures yet`} text={album === "Annual" ? "Pictures help with insurance claims and bond disputes." : "Keep before and after pictures of repairs here."} />
      )}
    </div>
  );
}
