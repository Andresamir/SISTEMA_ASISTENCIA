import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const TWILIO_ACCOUNT_SID = "AC46d0fe5ed4b61464bd96e4f275dafac3";
const TWILIO_AUTH_TOKEN = "afbcf858c8422e6ed4d8276ce7e07a79";
const TWILIO_SMS_NUMBER = "+14155238886";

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
    const { tutorPhone, message, studentId, studentName, tutorName, attendanceStatus } = body;

    if (!tutorPhone || !message) {
      return new Response(
        JSON.stringify({ success: false, error: "Faltan parámetros: tutorPhone y message son requeridos" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let cleanPhone = tutorPhone.replace(/\D/g, "");

    if (cleanPhone.length < 9) {
      return new Response(
        JSON.stringify({ success: false, error: `Número inválido: solo ${cleanPhone.length} dígitos.` }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (cleanPhone.length === 9) cleanPhone = "51" + cleanPhone;
    if (cleanPhone.length === 10) cleanPhone = "1" + cleanPhone;

    const formattedPhone = `+${cleanPhone}`;

    const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Messages.json`;
    const formData = new URLSearchParams();
    formData.append("From", TWILIO_SMS_NUMBER);
    formData.append("To", formattedPhone);
    formData.append("Body", message);

    const credentials = btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`);

    const twilioResponse = await fetch(twilioUrl, {
      method: "POST",
      headers: {
        "Authorization": `Basic ${credentials}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: formData.toString(),
    });

    const twilioData = await twilioResponse.json();

    if (!twilioResponse.ok) {
      return new Response(
        JSON.stringify({
          success: false,
          error: `Error Twilio ${twilioData.code}: ${twilioData.message}`,
          twilioCode: twilioData.code,
          twilioMessage: twilioData.message,
          moreInfo: twilioData.more_info,
          phoneUsed: formattedPhone,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Guardar log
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
            twilio_sid: twilioData.sid,
            attendance_status: attendanceStatus || "",
          }),
        });
      }
    } catch (_) { /* no crítico */ }

    return new Response(
      JSON.stringify({ success: true, messageSid: twilioData.sid, phoneUsed: formattedPhone }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: `Error interno: ${error}` }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
