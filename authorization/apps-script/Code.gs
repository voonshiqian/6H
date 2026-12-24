const CONFIG = {
  sheetName: "提交记录",
  folderName: "毕业网页照片和视频",
  maxFiles: 5,
  maxFileBytes: 10 * 1024 * 1024,
  maxTotalBytes: 30 * 1024 * 1024,
  maxNameLength: 80,
  maxNoteLength: 1000,
  allowedTypes: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/heic",
    "image/heif",
    "video/mp4",
    "video/quicktime",
    "video/webm",
    "video/x-msvideo",
    "video/x-m4v"
  ]
};

function doGet() {
  return HtmlService.createHtmlOutputFromFile("form")
    .setTitle("毕业照片和视频提交")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function setup() {
  ensureStorage();
  return "设置完成。表格已准备好，照片和视频会保存在你的 Google Drive 文件夹中。";
}

function ensureStorage() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  if (!spreadsheet) {
    throw new Error("请先在 Google 表格中打开 Apps Script，再运行 setup。");
  }

  let sheet = spreadsheet.getSheetByName(CONFIG.sheetName);
  if (!sheet) {
    sheet = spreadsheet.insertSheet(CONFIG.sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["提交时间", "姓名", "说明", "媒体名称", "媒体链接"]);
  }

  const properties = PropertiesService.getScriptProperties();
  if (!properties.getProperty("UPLOAD_FOLDER_ID")) {
    const folder = DriveApp.createFolder(CONFIG.folderName);
    properties.setProperty("UPLOAD_FOLDER_ID", folder.getId());
  }

  return {
    spreadsheet: spreadsheet,
    sheet: sheet,
    folderId: properties.getProperty("UPLOAD_FOLDER_ID")
  };
}

function submitPhotoForm(payload) {
  if (!payload || String(payload.website || "").trim()) {
    throw new Error("无法处理此提交。");
  }

  const name = String(payload.name || "").trim();
  const note = String(payload.note || "").trim();
  const photos = Array.isArray(payload.photos) ? payload.photos : [];
  if (!name || name.length > CONFIG.maxNameLength) {
    throw new Error("请填写姓名（最多 80 个字符）。");
  }
  if (note.length > CONFIG.maxNoteLength) {
    throw new Error("说明最多 1000 个字符。");
  }

  const uploads = [];
  let totalBytes = 0;
  photos.slice(0, CONFIG.maxFiles).forEach(function (photo) {
    if (!photo || typeof photo.data !== "string") {
      return;
    }
    const bytes = Utilities.base64Decode(photo.data);
    const size = bytes.length;
    if (size === 0) {
      return;
    }
    if (size > CONFIG.maxFileBytes) {
      throw new Error("每个文件不能超过 10 MB。");
    }

    const contentType = String(photo.type || "").toLowerCase();
    if (CONFIG.allowedTypes.indexOf(contentType) === -1) {
      throw new Error("请只上传照片或支持的视频文件。");
    }

    totalBytes += size;
    uploads.push(Utilities.newBlob(
      bytes,
      contentType,
      String(photo.name || "photo")
    ));
  });

  if (uploads.length === 0) {
    throw new Error("请至少选择一张照片或一个视频。");
  }
  if (totalBytes > CONFIG.maxTotalBytes) {
    throw new Error("所有文件合计不能超过 30 MB。");
  }

  const storage = ensureStorage();

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  const savedFiles = [];
  try {
    const folder = DriveApp.getFolderById(storage.folderId);
    uploads.forEach(function (blob, index) {
      const originalName = String(blob.getName() || "photo")
        .replace(/[\\/:*?"<>|]/g, "_")
        .slice(0, 120);
      const timestamp = Utilities.formatDate(
        new Date(),
        Session.getScriptTimeZone(),
        "yyyyMMdd_HHmmss"
      );
      blob.setName(timestamp + "_" + (index + 1) + "_" + originalName);
      savedFiles.push(folder.createFile(blob));
    });

    storage.sheet.appendRow([
      new Date(),
      safeCell(name),
      safeCell(note),
      savedFiles.map(function (file) { return safeCell(file.getName()); }).join("\n"),
      savedFiles.map(function (file) { return file.getUrl(); }).join("\n")
    ]);
    SpreadsheetApp.flush();
    return { fileCount: savedFiles.length };
  } catch (error) {
    savedFiles.forEach(function (file) {
      file.setTrashed(true);
    });
    console.error(error);
    throw new Error("提交失败，请稍后重试。");
  } finally {
    lock.releaseLock();
  }
}

function safeCell(value) {
  const text = String(value || "");
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}
