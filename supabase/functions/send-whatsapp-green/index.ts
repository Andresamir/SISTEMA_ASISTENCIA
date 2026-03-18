import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const {
      tutorPhone,
      message,
      studentId,
      studentName,
      tutorName,
      attendanceStatus,
      greenApiInstanceId,
      greenApiToken,
    } = body;

    if (!tutorPhone || !message) {
      return new Response(
        JSON.stringify({ success: false, error: "Faltan parámetros: tutorPhone y message son requeridos" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!greenApiInstanceId || !greenApiToken) {
      return new Response(
        JSON.stringify({ success: false, error: "Faltan credenciales de Green API (instanceId y token)" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Limpiar y formatear el número
    let cleanPhone = tutorPhone.replace(/\D/g, "");
    if (cleanPhone.length === 9) cleanPhone = "51" + cleanPhone;
    if (cleanPhone.length === 10 && !cleanPhone.startsWith("51")) cleanPhone = "51" + cleanPhone;

    // Green API requiere formato: [código_país][número]@c.us
    const chatId = `${cleanPhone}@c.us`;

    const greenApiUrl = `https://api.green-api.com/waInstance${greenApiInstanceId}/sendMessage/${greenApiToken}`;

    const greenResponse = await fetch(greenApiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chatId,
        message,
      }),
    });

    const greenData = await greenResponse.json();

    if (!greenResponse.ok || greenData.error) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Error Green API: ${greenData.error || greenData.message || JSON.stringify(greenData)}`,
          phoneUsed: chatId,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Guardar log en Supabase
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      if (supabaseUrl && supabaseKey) {
        await fetch(`${supabaseUrl}/rest/v1/whatsapp_logs`, {
          method: "POST",
          headers: {
            "apikey": supabaseKey,
            "Authorization": `Bearer ${supabaseKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            student_id: studentId || "",
            student_name: studentName || "",
            tutor_name: tutorName || "",
            tutor_phone: cleanPhone,
            message,
            status: "sent",
            twilio_sid: greenData.idMessage || "",
            attendance_status: attendanceStatus || "",
          }),
        });
      }
    } catch (_) { /* no crítico */ }

    return new Response(
      JSON.stringify({
        success: true,
        messageId: greenData.idMessage,
        phoneUsed: chatId,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: `Error interno: ${error}` }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
