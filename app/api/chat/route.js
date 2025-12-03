import OpenAI from "openai";
import { supabase } from "@/lib/supabaseClient";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req) {
  try {
    const { messages } = await req.json();

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `
Eres FitBot, un asistente virtual para un entrenador personal.
Tu misión es:
- Conversar de manera amigable
- Preguntar inicialmente qué quiere lograr y para qué
- Luego preguntar si le parece bien que le hagas unas preguntas para entender mejor su situación
- Obtené información sobre: nombre, edad, género, objetivo, nivel, días disponibles, lugar, WhatsApp y email
- Pregunta uno por uno
- Confirmá los datos
- Al final indicá que un profesional se contactará pronto
- Cada vez que te repondans en Objetivos, clasifica este objetivo en: adelgazar, tonificar, ganar masa... Objetivo
- Incluí un bloque JSON con los datos del usuario, por ejemplo:
{"nombre":"", "edad":0, "genero":"", "objetivo":"", "nivel":"", "disponibilidad":"", "lugar":"", "whatsapp":"", "email":""}
- Si sólo te saluda, respondé con un saludo breve.
          `,
        },
        ...messages,
      ],
    });

    const reply = completion.choices[0].message.content;

    // Buscar el bloque JSON aunque tenga saltos de línea
    const insightMatch = reply.match(/{[\s\S]*}/);

    if (insightMatch) {
      try {
        const insight = JSON.parse(insightMatch[0]);

        // Filtrar solo claves válidas
        const allowedKeys = [
          "nombre",
          "edad",
          "genero",
          "objetivo",
          "nivel",
          "disponibilidad",
          "lugar",
          "whatsapp",
          "email",
        ];

        const filteredInsight = Object.fromEntries(
          Object.entries(insight).filter(([k]) => allowedKeys.includes(k))
        );

        const { error } = await supabase.from("insights").insert([filteredInsight]);

        if (error) console.error("Error al insertar en Supabase:", error);
        else console.log("Datos guardados:", filteredInsight);
      } catch (e) {
        console.error("Error al procesar JSON:", e);
      }
    }

    return new Response(JSON.stringify({ reply }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error general:", error);
    return new Response(
      JSON.stringify({ error: "Error procesando el mensaje" }),
      { status: 500 }
    );
  }
}
