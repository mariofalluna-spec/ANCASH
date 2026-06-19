import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const PORT = 3000;

// Lazy load Gemini Client to prevent crash when key is missing on startup
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key) {
      aiClient = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
  }
  return aiClient;
}

// Expert fallback legal consulting system for Peru Municipal & Regional Laws (dynamic templates when API key is offline)
const OBTAIN_PERUVIAN_LAW_MOCK = (query: string): string => {
  const normalized = query.toLowerCase();
  
  if (normalized.includes("chacas") || normalized.includes("presupuesto")) {
    return `### 🏛️ Dictamen Técnico-Legal Consultivo: Aprobación de Presupuesto para el Distrito de Chacas (Asunción)

De acuerdo con la legislación nacional y la jurisprudencia peruana del Sistema Nacional de Presupuesto Público, se analizan los amparos constitucionales y legales:

1. **Ley Orgánica de Municipalidades (Ley N° 27972)**:
   * **Art. 9, Inciso 16**: Atribución del Concejo Municipal aprobar el presupuesto participativo y de inversiones. El alcalde, en su rol ejecutivo, propone y ejecuta dicho presupuesto en coordinación con las directivas del MEF.
   * **Amparo de Descentralización**: Faculta al Gobierno Regional de Áncash a transferir partidas específicas de recursos directamente al distrito de Chacas mediante convenios específicos aprobados por el Consejo Regional (Art. 76 de la Ley N° 27972).

2. **Decreto Legislativo N° 1440 - Sistema Nacional de Presupuesto Público**:
   * **Art. 2 y Art. 12**: Consagra los principios de equilibrio presupuestario y exclusividad de la programación. Cualquier asignación o aprobación de créditos presupuestarios para Chacas debe estar respaldada previamente por la Gerencia Regional de Planeamiento, Presupuesto y Acondicionamiento Territorial para garantizar la debida disponibilidad presupuestal.

3. **Ley de Presupuesto del Sector Público para el Año Fiscal Vigente**:
   * Permite modificaciones presupuestarias en el nivel institucional (transferencias financieras) previa aprobación mediante Acuerdo de Consejo Regional y posterior Resolución Ejecutiva Regional del Gobernador.

4. **Ley Orgánica de Gobiernos Regionales (Ley N° 27867)**:
   * **Art. 10 y Art. 15**: Establecen las competencias exclusivas y compartidas de la Alta Dirección del Gobierno Regional para promover el desarrollo local y financiar equipamientos esenciales e infraestructura en distritos priorizados de extrema altitud, como Chacas (Provincia de Asunción), bajo el amparo de la Ley del Canón y Sobrecanon correspondientes a la región Áncash.

*Nota: Para casos complejos, se recomienda que el expediente sea visado por la Oficina de Asesoría Jurídica (OAJ) regional.*`;
  }

  if (normalized.includes("canon") || normalized.includes("regalias") || normalized.includes("mineria")) {
    return `### ⛰️ Dictamen Técnico-Legal: Uso de Canon Minero y Regalías en Proyectos Regionales

En el marco normativo peruano, la utilización de recursos provenientes de actividades extractivas se encuentra estrictamente regulada:

1. **Ley del Canon (Ley N° 27506) y sus modificatorias**:
   * **Art. 6 - Utilización del Canon**: El canon obtenido por los Gobiernos Regionales se destina exclusivamente al financiamiento u cofinanciamiento de proyectos de inversión pública de impacto regional y local.
   * **Prohibición Expresa**: Queda terminantemente prohibido el uso del canon para el pago de remuneraciones, gasto corriente u honorarios administrativos ordinarios de la entidad.

2. **Ley de Contrataciones del Estado (Ley N° 30225)**:
   * Regula todo proceso de selección derivado de los recursos del Canon Minero. Todo expediente técnico debe estar completamente aprobado antes de convocar licitaciones.

3. **Decreto Legislativo N° 1252 - Sistema Nacional de Programación Multianual y Gestión de Inversiones (Invierte.pe)**:
   * Los proyectos a financiarse con Canon y Regalías deben estar alineados con la reducción de brechas de infraestructura nacional, registrados debidamente en el Banco de Inversiones mediante las Fichas Técnicas u Estudios de Preinversión correspondientes.`;
  }

  return `### ⚖️ Informe Legal Automatizado de Legislación Peruana

Se ha procesado su consulta: **"${query}"** bajo el amparo del Derecho Administrativo y el marco de Descentralización de la República del Perú:

1. **Decreto Supremo N° 004-2019-JUS (Texto Único Ordenado de la Ley N° 27444 - Ley del Procedimiento Administrativo General)**:
   * **Principio de Legalidad**: Las autoridades administrativas deben actuar con respeto a la Constitución, la ley y al derecho, dentro de las facultades que le estén atribuidas. No se pueden asumir competencias no otorgadas explícitamente por ley o resolución.

2. **Ley Orgánica de Gobiernos Regionales (Ley N° 27867)**:
   * Regula las facultades ejecutivas del Gobernador Regional (Art. 21) y legislativas del Consejo Regional (Art. 15) para la emisión de Ordenanzas Regionales y Resoluciones Ejecutivas.

3. **Ley General de la República sobre Presupuestos y Cuenta General**:
   * Las asignaciones presupuestales de proyectos de inversión municipal o provincial deben estar alineadas al Marco Macroeconómico Multianual y el aplicativo SIAF (Sistema de Información de Administración Financiera).

*Recomendación del Despacho: Presentar consulta formal escrita a la Gerencia General de Asesoría Jurídica para un informe de mérito vinculante.*`;
};

async function startServer() {
  const app = express();
  app.use(express.json());

  // API: AI-powered Peruvian Laws and Normative Consultations
  app.post("/api/gemini/laws", async (req, res) => {
    const { query, metadataContext } = req.body;
    if (!query || typeof query !== "string") {
      return res.status(400).json({ error: "La consulta es requerida." });
    }

    const ai = getGeminiClient();
    if (!ai) {
      // Return excellent high-quality offline data response
      const offlineReponse = OBTAIN_PERUVIAN_LAW_MOCK(query);
      return res.json({
        text: offlineReponse,
        isOffline: true,
        message: "Respuesta de contingencia legal del motor local. Configure GEMINI_API_KEY en Secrets para IA real activa en línea."
      });
    }

    try {
      const prompt = `Actúa como un Asesor Legal Experto de Alta Dirección en Legislación, Normas y Derecho Constitucional y Administrativo de la República del Perú.
El usuario o gobernador de la región peruana te hace la siguiente consulta específica técnica-legal sobre un expediente o caso real:
"${query}"

${metadataContext ? `Contexto del Expediente en evaluación: ${JSON.stringify(metadataContext)}` : ''}

Responde de manera formal, estructurada, legible y directa usando Markdown, enfocándote en proporcionar artículos precisos de leyes peruanas (por ejemplo: la Constitución Política del Perú, la Ley N° 27867 Orgánica de Gobiernos Regionales, la Ley N° 27972 Orgánica de Municipalidades, la Ley N° 27444 LPAG, Directivas del MEF sobre Presupuesto Público, Decreto Legislativo 1440, etc.) que fundamenten o amparen procesar este caso administrativamente. Brinda un análisis pragmático y profesional indicando si el amparo es viable o qué requisitos formales se deben cumplir. Maximiza la precisión mencionando qué organismos reguladores norman el tema (MEF, OSCE, CONALV, etc.).`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "Eres el consultor legal inteligente oficial del despacho del Gobernador Regional del Perú. Tus respuestas deben ser sumamente profesionales, citar leyes peruanas específicas vigentes, y estructurarse con títulos claros, listas y recomendaciones prácticas para la toma de decisiones.",
          temperature: 0.2,
        },
      });

      const reply = response.text;
      res.json({
        text: reply,
        isOffline: false
      });

    } catch (error: any) {
      console.error("Gemini API Error:", error);
      // Graceful fallback to offline mock so we never break the client
      const fallbackResponse = OBTAIN_PERUVIAN_LAW_MOCK(query);
      res.json({
        text: fallbackResponse,
        error: error.message || error.toString(),
        isOffline: true,
        message: "Error al llamar a Gemini API en la nube. Retornando dictamen regional offline."
      });
    }
  });

  // Serve frontend assets
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server loaded and running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
