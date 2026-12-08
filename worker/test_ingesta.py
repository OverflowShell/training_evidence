"""Pruebas de la ingesta con un XML de ejemplo (sin red).

Ejecutar:  python -m unittest test_ingesta -v
"""

import unittest
import xml.etree.ElementTree as ET

from ingesta import clasificar, es_relevante, fusionar, parsear, puntuar, slugificar

XML = """
<PubmedArticle>
  <MedlineCitation>
    <PMID>41343037</PMID>
    <Article>
      <ArticleTitle>The Resistance Training Dose Response: Volume and Hypertrophy</ArticleTitle>
      <Abstract>
        <AbstractText Label="RESULTS">Weekly set volume increased muscle hypertrophy and strength.</AbstractText>
      </Abstract>
      <AuthorList>
        <Author><ForeName>Joshua C</ForeName><LastName>Pelland</LastName></Author>
      </AuthorList>
      <Journal><Title>Sports Medicine</Title>
        <JournalIssue><PubDate><Year>2026</Year></PubDate></JournalIssue>
      </Journal>
      <PublicationTypeList><PublicationType>Meta-Analysis</PublicationType></PublicationTypeList>
    </Article>
    <MeshHeadingList><MeshHeading><DescriptorName>Resistance Training</DescriptorName></MeshHeading></MeshHeadingList>
  </MedlineCitation>
  <PubmedData><ArticleIdList>
    <ArticleId IdType="doi">10.1007/s40279-025-02344-w</ArticleId>
  </ArticleIdList></PubmedData>
</PubmedArticle>
"""


class TestIngesta(unittest.TestCase):
    def test_parsear(self):
        e = parsear(ET.fromstring(XML))
        self.assertEqual(e["pmid"], "41343037")
        self.assertEqual(e["doi"], "10.1007/s40279-025-02344-w")
        self.assertEqual(e["anio"], 2026)
        self.assertEqual(e["autores"], ["Joshua C Pelland"])
        self.assertIn("hipertrofia", e["temas"])
        self.assertIn("volumen", e["temas"])
        self.assertEqual(e["puntaje"], 40)
        self.assertFalse(e["retractado"])

    def test_slug(self):
        self.assertEqual(slugificar("¿Cuánto volumen? ¡Hipertrofia!", "2026"),
                         "cuanto-volumen-hipertrofia-2026")

    def test_clasificar_y_puntuar(self):
        self.assertIn("fuerza", clasificar("Strength gains", ""))
        self.assertEqual(puntuar(["Journal Article"]), 5)


if __name__ == "__main__":
    unittest.main()


def test_fusionar_conserva_y_agrega():
    viejos = [{"pmid": "1", "anio": 2024, "puntaje": 10, "titulo": "Viejo"}]
    nuevos = [
        {"pmid": "1", "anio": 2024, "puntaje": 10, "titulo": "Viejo corregido"},
        {"pmid": "2", "anio": 2026, "puntaje": 40, "titulo": "Nuevo"},
    ]
    fusion, agregados = fusionar(viejos, nuevos)
    assert agregados == 1
    assert [e["pmid"] for e in fusion] == ["2", "1"]  # ordenado por año
    assert fusion[1]["titulo"] == "Viejo corregido"  # gana la versión nueva


def test_relevancia_excluye_casos_y_cirugia():
    assert es_relevante("Resistance training to failure in older adults", "muscle strength improved", ["Randomized Controlled Trial"])
    assert not es_relevante("Protein in PCOS: A Case Report", "resistance training and muscle mass", ["Case Reports"])
    assert not es_relevante("Pectoralis major tendon repair: A case series", "bench press injury, strength deficits", ["Journal Article"])
