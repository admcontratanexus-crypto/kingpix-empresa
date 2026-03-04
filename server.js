require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const axios = require("axios");
const { v4: uuidv4 } = require("uuid");

const app = express();
app.use(bodyParser.json());

const PORT = process.env.PORT || 3000;

const ADMIN_NUMBER = process.env.ADMIN_NUMBER;
const ZAPI_TOKEN = process.env.ZAPI_TOKEN;
const ZAPI_INSTANCE = process.env.ZAPI_INSTANCE;

let pedidos = {};

async function enviar(numero, mensagem) {
  await axios.post(
    https://api.z-api.io/instances/${ZAPI_INSTANCE}/token/${ZAPI_TOKEN}/send-text,
    {
      phone: numero,
      message: mensagem
    }
  );
}

app.post("/webhook", async (req, res) => {

  const mensagem = req.body.text?.message;
  const numero = req.body.phone;

  if (!mensagem) return res.sendStatus(200);

  // ADMIN
  if (numero === ADMIN_NUMBER) {

    if (mensagem.startsWith("/enviar")) {
      const partes = mensagem.split(" ");
      const numeroCliente = partes[1];
      const link = partes[2];

      pedidos[numeroCliente].status = "link_enviado";

      await enviar(
        numeroCliente,
        💰 Valor: R$${pedidos[numeroCliente].valor}\n\nPague aqui:\n${link}\n\nDepois envie *PAGO*
      );

      await enviar(ADMIN_NUMBER, "Link enviado.");
    }

    if (mensagem.startsWith("/confirmar")) {
      const partes = mensagem.split(" ");
      const numeroCliente = partes[1];

      await enviar(numeroCliente, "✅ Transferência enviada com sucesso!");
      delete pedidos[numeroCliente];

      await enviar(ADMIN_NUMBER, "Operação finalizada.");
    }

    return res.sendStatus(200);
  }

  // CLIENTE ENVIA VALOR
  if (!isNaN(mensagem)) {

    pedidos[numero] = {
      id: uuidv4(),
      valor: parseFloat(mensagem),
      status: "aguardando_link"
    };

    await enviar(numero, "Pedido registrado. Aguarde link.");

    await enviar(
      ADMIN_NUMBER,
      Novo pedido\nCliente: ${numero}\nValor: ${mensagem}
    );
  }

  // CLIENTE CONFIRMA PAGAMENTO
  if (mensagem.toUpperCase() === "PAGO") {

    pedidos[numero].status = "aguardando_chave";

    await enviar(numero, "Envie sua chave Pix para receber o valor.");

    await enviar(
      ADMIN_NUMBER,
      Cliente ${numero} pagou.\nAguardando chave Pix.
    );
  }

  // CLIENTE ENVIA CHAVE PIX
  if (pedidos[numero] && pedidos[numero].status === "aguardando_chave") {

    pedidos[numero].chavePix = mensagem;
    pedidos[numero].status = "aguardando_transferencia";

    await enviar(numero, "Chave recebida. Transferência será feita.");

    await enviar(
      ADMIN_NUMBER,
      Enviar ${pedidos[numero].valor} para:\n${mensagem}
    );
  }

  res.sendStatus(200);
});

app.listen(PORT, () => {
  console.log("KINGPIX rodando...");
});
