FROM scratch
ARG REVISION
LABEL org.opencontainers.image.source="https://github.com/PursuitCane/opc-coach" org.opencontainers.image.revision=$REVISION
COPY public/ /site/
COPY compiled/ /site/
COPY guest-server /guest-server
USER 1000:1000
EXPOSE 8080
ENTRYPOINT ["/guest-server"]
