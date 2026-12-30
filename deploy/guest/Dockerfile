FROM scratch
COPY public/ /site/
COPY guest-server /guest-server
COPY compiled/ /site/
ARG REVISION
ARG VERSION
ENV SITE_REVISION=$REVISION SITE_VERSION=$VERSION
LABEL org.opencontainers.image.source="https://github.com/PursuitCane/opc-coach" org.opencontainers.image.revision=$REVISION
USER 1000:1000
EXPOSE 8080
ENTRYPOINT ["/guest-server"]
