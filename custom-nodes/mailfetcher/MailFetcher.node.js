// custom-nodes/mailfetcher/MailFetcher.node.js

const Imap = require("node-imap");
const {
  INodeType,
  INodeExecutionData,
  INodeTypeDescription,
} = require("n8n-workflow");
const { inspect } = require("util");
const qp = require("quoted-printable");
const libmime = require("libmime");

class MailFetcher {
  description = {
    displayName: "Mail Fetcher",
    name: "mailFetcher",
    group: ["transform"],
    version: 1,
    description: "Fetches recent emails via IMAP",
    defaults: {
      name: "Mail Fetcher",
    },
    inputs: ["main"],
    outputs: ["main"],
    properties: [
      {
        displayName: "Number of emails",
        name: "emailCount",
        type: "number",
        default: 3,
        typeOptions: {
          minValue: 1,
          maxValue: 50,
        },
        description: "How many of the most recent emails to fetch",
      },
    ],
  };

  async execute() {
    const items = this.getInputData();
    const returnData = [];
    const emailCount = this.getNodeParameter("emailCount", 0) || 3;

    const imap = new Imap({
      user: process.env.MAIL_USER || "roy@holliger.email",
      password: process.env.MAIL_PASS || "Z$a3kl4eJ%3g*jd&LkbcL^", // ⚠️ don't hardcode this in production
      host: "mail.infomaniak.com",
      port: 993,
      tls: true,
    });

    const openInbox = () => {
      return new Promise((resolve, reject) => {
        imap.openBox("INBOX", true, (err, box) => {
          if (err) return reject(err);
          resolve(box);
        });
      });
    };

    await new Promise((resolve, reject) => {
      imap.once("ready", async () => {
        try {
          const inbox = await openInbox();

          const total = inbox.messages.total;

          const fromSeq = Math.max(1, total - emailCount + 1);

          const f = imap.seq.fetch(`${fromSeq}:${total}`, {
            bodies: ["HEADER.FIELDS (FROM TO SUBJECT DATE)", "TEXT"],
            struct: true,
          });

          f.on("message", (msg, seqno) => {
            const prefix = `(#${seqno}) `;
            let buffer = "";
            let body = "";
            let parsedHeader = "";
            let decodedSubject = "";

            msg.on("body", (stream, info) => {
              stream.on("data", (chunk) => {
                buffer += chunk.toString("utf8");
              });

              stream.once("end", () => {
                if (info.which === "TEXT") {
                  body = buffer;
                } else {
                  parsedHeader = Imap.parseHeader(buffer);
                }
              });
            });

            msg.once("end", () => {
              returnData.push({
                json: {
                  seqno,
                  from: parsedHeader.from?.[0] || "",
                  to: parsedHeader.to?.[0] || "",
                  subject: parsedHeader.subject?.[0] || "",
                  date: parsedHeader.date?.[0] || "",
                  body: body ? body.substring(0, 10000) : "",
                },
              });
            });
          });

          f.once("error", (err) => reject(err));
          f.once("end", () => {
            imap.end();
            resolve();
          });
        } catch (err) {
          reject(err);
        }
      });

      imap.once("error", (err) => reject(err));
      imap.connect();
    });

    return this.prepareOutputData(returnData);
  }
}

module.exports = { MailFetcher };
