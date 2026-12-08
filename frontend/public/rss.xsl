<?xml version="1.0" encoding="UTF-8"?>
<!-- Hoja de estilo para humanos: los lectores RSS ignoran este
     archivo y leen el XML; el navegador lo usa para mostrar el
     feed como una página legible en vez de código crudo. -->
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" encoding="UTF-8" indent="yes"/>
  <xsl:template match="/">
    <html lang="es">
      <head>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
        <title><xsl:value-of select="rss/channel/title"/></title>
        <style>
          body { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; margin: 0; background: #f4f7f5; color: #14201d; }
          .contenedor { max-width: 760px; margin: 0 auto; padding: 28px 18px 48px; }
          h1 { font-size: 1.6rem; margin: 0 0 6px; }
          .descripcion { color: #4b5b56; margin: 0 0 18px; }
          .caja { background: #fff; border: 1px solid #d8e2dd; border-radius: 14px; padding: 16px 18px; margin-bottom: 18px; }
          .caja h2 { font-size: 1.05rem; margin: 0 0 8px; }
          .caja p { margin: 0 0 8px; color: #4b5b56; font-size: .95rem; }
          code { background: #eef4f1; border: 1px solid #d8e2dd; border-radius: 8px; padding: 2px 7px; font-size: .9rem; word-break: break-all; }
          .item { background: #fff; border: 1px solid #d8e2dd; border-radius: 14px; padding: 16px 18px; margin-bottom: 12px; }
          .item h3 { margin: 0 0 6px; font-size: 1.02rem; }
          .item h3 a { color: #0f766e; text-decoration: none; }
          .item h3 a:hover { text-decoration: underline; }
          .item p { margin: 0; color: #4b5b56; font-size: .92rem; }
          .categoria { display: inline-block; margin-top: 8px; font-size: .78rem; font-weight: 700; color: #0f766e; background: #e6f4f1; border-radius: 999px; padding: 2px 9px; }
          @media (prefers-color-scheme: dark) {
            body { background: #0d1513; color: #e8f0ed; }
            .caja, .item { background: #14201d; border-color: #26362f; }
            .descripcion, .caja p, .item p { color: #a7bab2; }
            code { background: #1b2b26; border-color: #26362f; }
            .categoria { background: #17332c; color: #5eead4; }
            .item h3 a { color: #5eead4; }
          }
        </style>
      </head>
      <body>
        <div class="contenedor">
          <h1><xsl:value-of select="rss/channel/title"/></h1>
          <p class="descripcion"><xsl:value-of select="rss/channel/description"/></p>
          <div class="caja">
            <h2>Esto es un feed RSS</h2>
            <p>No es una página web común: es un archivo que los lectores de RSS (Feedly, Inoreader, Thunderbird y otros) leen para avisarte cuando aparecen estudios nuevos, sin que tengas que entrar a la página.</p>
            <p>Para suscribirte, copia la dirección de esta página y pégala en tu lector RSS. Abajo ves los estudios más recientes que contiene el feed ahora mismo.</p>
          </div>
          <xsl:for-each select="rss/channel/item">
            <article class="item">
              <h3><a href="{link}"><xsl:value-of select="title"/></a></h3>
              <p><xsl:value-of select="description"/></p>
              <span class="categoria"><xsl:value-of select="category"/></span>
            </article>
          </xsl:for-each>
        </div>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
