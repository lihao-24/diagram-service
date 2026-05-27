# Vendored draw.io

Source: https://github.com/jgraph/drawio/releases/download/v30.0.2/draw.war
Version: v30.0.2
Imported at: 2026-05-27
SHA-256: 1c9f08e75092599ceaf8766de31634191a42ede9eb56a4a7df895e4d3b44e042

Do not edit draw.io as React components. Upgrade this directory in a dedicated change and rerun iframe, XML load, autosave, manual save, SVG export, and keyboard shortcut checks.

Import notes:

```bash
curl -L -o /tmp/drawio-v30.0.2/draw.war https://github.com/jgraph/drawio/releases/download/v30.0.2/draw.war
shasum -a 256 /tmp/drawio-v30.0.2/draw.war
unzip /tmp/drawio-v30.0.2/draw.war -d /tmp/drawio-v30.0.2/webapp
cp -R /tmp/drawio-v30.0.2/webapp/. public/drawio/
rm -rf public/drawio/WEB-INF public/drawio/META-INF
```
