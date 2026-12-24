import { useAuth } from "@/contexts/AuthProvider"
import { useAlbum } from "@/hooks/useAlbum"
import { PartnerNotLinkedBack } from "@/lib/album/supabaseAlbum"
import { AlbumNotice } from "./AlbumNotice"
import { AlbumScreen } from "./AlbumScreen"
import "./album.css"
import { useTexts } from "@/hooks/useLanguage"
import { albumTexts } from "./texts"

interface Props {
  onLinkPartner(): void
}

/** Pestaña Juntitos: el álbum de fotos de los dos. */
export default function AlbumTab({ onLinkPartner }: Props) {
  const t = useTexts(albumTexts)
  const { user, profile, partner } = useAuth()
  if (!user || !profile) return <AlbumNotice title={t.searching} />
  if (!profile.partner_id) {
    return (
      <AlbumNotice title={t.forTwo}>
        <p>{t.forTwoHint}</p>
        <button type="button" className="album-cta" onClick={onLinkPartner}>
          {t.linkPartner}
        </button>
      </AlbumNotice>
    )
  }
  return <CoupleAlbum me={user.id} partnerId={profile.partner_id} partnerName={partner?.name} onLinkPartner={onLinkPartner} />
}

function CoupleAlbum({ me, partnerId, partnerName, onLinkPartner }: Props & { me: string; partnerId: string; partnerName?: string }) {
  const t = useTexts(albumTexts)
  const actions = useAlbum(me, partnerId)
  const { album, photosLoaded, error, retry } = actions

  if (error instanceof PartnerNotLinkedBack) {
    return (
      <AlbumNotice title={t.notLinkedBack(partnerName)}>
        <p>{t.notLinkedBackHint}</p>
        <button type="button" className="album-cta" onClick={retry}>
          {t.alreadyLinked}
        </button>
        <button type="button" className="album-quiet" onClick={onLinkPartner}>
          {t.checkLink}
        </button>
      </AlbumNotice>
    )
  }
  if (error) {
    return (
      <AlbumNotice title={t.openFailed}>
        <p>{t.openFailedHint}</p>
        <button type="button" className="album-cta" onClick={retry}>
          {t.retry}
        </button>
      </AlbumNotice>
    )
  }
  if (!album || !photosLoaded) return <AlbumNotice title={t.searching} />
  return <AlbumScreen key={album.id} album={album} actions={actions} me={{ id: me }} partner={{ id: partnerId, name: partnerName }} />
}
