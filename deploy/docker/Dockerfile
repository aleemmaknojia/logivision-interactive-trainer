# LogiVision Training Studio class server in a Linux container.
# The web app and the class API run on port 7400; accounts and progress live in SQL Server.
# Use docker-compose.yml to run it together with SQL Server (see deploy/docker/README.md).
#
#   docker build -t logivision-class -f deploy/docker/Dockerfile .      (from the repository root)
#
# app.html is built from src\ by build.ps1 and committed; run "build.ps1 -HtmlOnly" first if you changed src\.

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY LogiVisionClassServer.csproj ServerMain.cs ClassServer.cs JsonCompat.cs app.html ./
RUN dotnet publish LogiVisionClassServer.csproj -c Release -o /out \
      -p:SelfContained=false -p:PublishSingleFile=false -p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/runtime:8.0
WORKDIR /app
COPY --from=build /out/ ./
COPY deploy/docker/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod 755 /usr/local/bin/docker-entrypoint.sh \
 && mkdir -p /var/lib/logivision && chown "$APP_UID" /var/lib/logivision
ENV LV_DATA_DIR=/var/lib/logivision \
    LV_PORT=7400
VOLUME /var/lib/logivision
EXPOSE 7400
USER $APP_UID
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD bash -c 'exec 3<>/dev/tcp/127.0.0.1/${LV_PORT} && printf "GET /class/api/info HTTP/1.0\r\n\r\n" >&3 && grep -q "200 OK" <&3' || exit 1
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
