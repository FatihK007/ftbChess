const { app, BrowserWindow } = require("electron");
const path = require("path");
const { spawn } = require("child_process");
const http = require("http");
let backend;
function waitForApi(tries=40) {
  return new Promise(resolve => {
    const check = () => {
      const req=http.get("http://127.0.0.1:3001/api/health",res=>{res.resume();resolve(true);});
      req.on("error",()=>{if(tries--<=0)return resolve(false);setTimeout(check,500);});
      req.setTimeout(700,()=>req.destroy());
    };check();
  });
}
async function createWindow() {
  const win=new BrowserWindow({width:1440,height:940,minWidth:960,minHeight:680,title:"ftbChess",backgroundColor:"#111827",
    webPreferences:{contextIsolation:true,nodeIntegration:false}});
  if(app.isPackaged){
    const serverPath=path.join(process.resourcesPath,"app.asar.unpacked","server","index.js");
    backend=spawn(process.execPath,[serverPath],{env:{...process.env,ELECTRON_RUN_AS_NODE:"1",PORT:"3001",FTB_DATA_DIR:path.join(app.getPath("userData"),"data"),FTB_PUBLIC_DIR:path.join(app.getAppPath(),"dist")},stdio:"ignore",windowsHide:true});
    await waitForApi();
    await win.loadURL("http://127.0.0.1:3001");
  }else{
    await win.loadURL(process.env.FTBCHESS_URL||"http://127.0.0.1:5173");
  }
}
app.whenReady().then(createWindow);
app.on("before-quit",()=>{if(backend)backend.kill();});
app.on("window-all-closed",()=>{if(process.platform!=="darwin")app.quit();});
