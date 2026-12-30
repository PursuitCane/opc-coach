package main

import (
    "encoding/json"
    "net/http"
    "log"
    "os"
    "time"
    "path"
    "strings"
)

var revision = os.Getenv("SITE_REVISION")
var version = os.Getenv("SITE_VERSION")

func main() {
    port := os.Getenv("PORT")
    if port == "" { port="8080" }
    site := http.FileServer(http.Dir("/site"))
    http.HandleFunc("/api/health", func(w http.ResponseWriter, r *http.Request) {
        w.Header().Set("Content-Type","application/json")
        w.Header().Set("Cache-Control","no-store")
        json.NewEncoder(w).Encode(map[string]any{"ok":true,"mode":"guest","revision":revision,"version":version})
    })
    http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
        if r.Method!="GET" && r.Method!="HEAD" { w.WriteHeader(405);return }
        p:=path.Clean("/"+r.URL.Path)
        if p!="/" {
            info, err:=os.Stat("/site"+p)
            if err!=nil || info.IsDir(){http.NotFound(w,r);return}
        }
        w.Header().Set("Cache-Control","no-cache")
        if strings.HasPrefix(p,"/assets/"){w.Header().Set("Cache-Control","public,max-age=31536000,immutable")}
        if strings.HasSuffix(p,".js"){w.Header().Set("Content-Type","text/javascript; charset=utf-8")}
        if strings.HasSuffix(p,".css"){w.Header().Set("Content-Type","text/css; charset=utf-8")}
        site.ServeHTTP(w,r)
    })
    log.Printf("OPC guest %s %s on :%s",version,revision,port)
    server:=http.Server{Addr:":"+port,ReadHeaderTimeout:10*time.Second,IdleTimeout:60*time.Second}
    log.Fatal(server.ListenAndServe())
}
