import type { ReactElement } from 'react'
import { Icon, Stack } from '@hrl/core-ui'
import {
  DOCUMENTS_DESCRIPTION,
  DOCUMENTS_TITLE,
  DOCUMENT_GROUPS,
} from '@/pages/landing/landing-content'
import { SectionHeading } from '@/pages/landing/SectionHeading'

export function DocumentsSection(): ReactElement {
  return (
    <section
      id="documentos"
      className="ex-landing__band ex-landing__band--soft ex-landing__documents"
      aria-labelledby="documentos-title"
    >
      <div className="ex-landing__container">
        <SectionHeading
          id="documentos-title"
          title={DOCUMENTS_TITLE}
          description={DOCUMENTS_DESCRIPTION}
        />

        {DOCUMENT_GROUPS.map((group) => (
          <div
            key={group.title}
            className="ex-landing__doc-group"
            data-reveal="up"
          >
            {/* hrl-nativo: enlaces de ancla/descarga/correo; el kit no tiene Link */}
            <h3 className="ex-landing__doc-group-title">{group.title}</h3>
            <ul className="ex-landing__doc-list">
              {group.documents.map((document) => (
                <Stack
                  as="li"
                  direction="row"
                  key={document.file}
                  className="ex-landing__doc-row"
                >
                  <div className="ex-landing__doc-body">
                    <p className="ex-landing__doc-title">{document.title}</p>
                    <p className="ex-landing__doc-reference">
                      {document.reference}
                    </p>
                  </div>
                  <a
                    className="ex-landing__doc-download"
                    href={document.file}
                    download
                    aria-label={`Descargar ${document.title} (PDF)`}
                  >
                    <Icon
                      name="sh-export"
                      size={16}
                      className="ex-landing__icon-small"
                      aria-hidden="true"
                    />
                    <span className="ex-landing__doc-download-label">
                      Descargar PDF
                    </span>
                  </a>
                </Stack>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  )
}
