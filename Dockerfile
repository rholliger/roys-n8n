FROM n8nio/n8n:latest

USER root
RUN mkdir -p /custom-nodes && chown -R node:node /custom-nodes

USER node
COPY ./custom-nodes /custom-nodes
RUN npm install --prefix /custom-nodes moment node-imap quoted-printable html-to-text libmime
