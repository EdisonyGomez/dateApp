import { useAuth } from "@/contexts/AuthProvider"
import { useAlbum } from "@/hooks/useAlbum"
import { PartnerNotLinkedBack } from "@/lib/album/supabaseAlbum"
import { AlbumNotice } from "./AlbumNotice"
import { AlbumScreen } from "./AlbumScreen"
import "./album.css"

interface Props {
  onLinkPartner(): void
}

/** Pestaña Juntitos: el álbum de fotos de los dos. */
export default function AlbumTab({ onLinkPartner }: Props) {
  const { user, profile, partner } = useAuth()
  if (!user || !profile) return <AlbumNotice title="Buscando su álbum…" />
  if (!profile.partner_id) {
    return (
      <AlbumNotice title="Este álbum es de dos">
        <p>Vincula a tu pareja y empiecen a pegar sus fotos juntos.</p>
        <button type="button" className="album-cta" onClick={onLinkPartner}>
          Vincular a mi pareja
        </button>
      </AlbumNotice>
    )
  }
  return <CoupleAlbum me={user.id} partnerId={profile.partner_id} partnerName={partner?.name} onLinkPartner={onLinkPartner} />
}

function CoupleAlbum({ me, partnerId, partnerName, onLinkPartner }: Props & { me: string; partnerId: string; partnerName?: string }) {
  const actions = useAlbum(me, partnerId)
  const { album, photosLoaded, error, retry } = actions

  if (error instanceof PartnerNotLinkedBack) {
    return (
      <AlbumNotice title={`Falta que ${partnerName || "tu pareja"} te vincule`}>
        <p>El álbum se abre cuando los dos se vinculan entre sí. Pídele que entre a su diario, abra el menú de su avatar, toque “Vincular a mi pareja” y escriba tu correo.</p>
        <button type="button" className="album-cta" onClick={retry}>
          Ya me vinculó
        </button>
        <button type="button" className="album-quiet" onClick={onLinkPartner}>
          Revisar el vínculo
        </button>
      </AlbumNotice>
    )
  }
  if (error) {
    return (
      <AlbumNotice title="No se pudo abrir el álbum">
        <p>Revisa tu conexión. Las fotos siguen guardadas.</p>
        <button type="button" className="album-cta" onClick={retry}>
          Intentar de nuevo
        </button>
      </AlbumNotice>
    )
  }
  if (!album || !photosLoaded) return <AlbumNotice title="Buscando su álbum…" />
  return <AlbumScreen key={album.id} album={album} actions={actions} me={{ id: me }} partner={{ id: partnerId, name: partnerName }} />
}
