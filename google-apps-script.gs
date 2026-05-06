
/**
 * HR WebApp Master Script - Version 35.0 (Payroll Correction & Cell Delete)
 */

function doGet(e) {
  var action = e.parameter.action;
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  try {
    switch(action) {
      case 'getEmployees': return getDataFromSheet(ss, "Employees");
      case 'getTimeRecords': return getDataFromSheet(ss, "TimeRecords");
      case 'getLeaveRecords': return getDataFromSheet(ss, "LeaveRecords");
      case 'getAnnouncements': return getDataFromSheet(ss, "Announcements");
      case 'getPayslips': return getDataFromSheet(ss, "Payslips");
      case 'getProductionPlans': return getDataFromSheet(ss, "ProductionPlans");
      case 'getProductionRecords': return getDataFromSheet(ss, "ProductionRecords");
      case 'getHolidays': return getDataFromSheet(ss, "Holidays");
      case 'test': return createJsonResponse({ status: "connected", timestamp: new Date().toISOString() });
      default: return createJsonResponse({ error: "Invalid Action: " + action });
    }
  } catch (err) {
    return createJsonResponse({ error: "GET_ERROR", message: err.toString() });
  }
}

function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  try {
    if (!e.postData || !e.postData.contents) {
      return createJsonResponse({ error: "NO_DATA" });
    }

    var payload = JSON.parse(e.postData.contents);
    var action = payload.action; 
    var data = payload.data; 

    // --- ระบบลบข้อมูลแบบแม่นยำรายแถว/Cell ---
    if (action.indexOf("delete") === 0) {
      var sheetName = "";
      if (action === "deleteTimeRecord") sheetName = "TimeRecords";
      else if (action === "deleteLeaveRecord") sheetName = "LeaveRecords";
      else if (action === "deleteHoliday") sheetName = "Holidays";

      if (sheetName) {
        var sheet = ss.getSheetByName(sheetName);
        if (!sheet) return createJsonResponse({ error: "Sheet not found" });

        var values = sheet.getDataRange().getValues();
        var headers = values[0].map(function(h) { return h.toString().toLowerCase().trim(); });
        var deletedCount = 0;

        if (action === "deleteTimeRecord" || action === "deleteLeaveRecord") {
          var uIdx = headers.indexOf("userid");
          if (uIdx === -1) uIdx = headers.indexOf("รหัสพนักงาน");
          var dIdx = headers.indexOf("date");
          if (dIdx === -1) dIdx = headers.indexOf("วันที่");
          if (dIdx === -1) dIdx = headers.indexOf("startdate");

          var targetUser = String(data.userId || data.userid).trim();
          var targetDate = String(data.date || data.startDate).trim();

          for (var i = values.length - 1; i >= 1; i--) {
            var rowUser = String(values[i][uIdx]).trim();
            var rowDate = values[i][dIdx] instanceof Date 
              ? Utilities.formatDate(values[i][dIdx], ss.getSpreadsheetTimeZone(), "yyyy-MM-dd")
              : String(values[i][dIdx]).trim();

            if (rowUser === targetUser && rowDate === targetDate) {
              sheet.deleteRow(i + 1);
              deletedCount++;
            }
          }
        } else {
          var idIdx = headers.indexOf("id");
          if (idIdx === -1) idColIdx = 0;
          var searchId = String(data.id || data).trim();
          for (var i = values.length - 1; i >= 1; i--) {
            if (String(values[i][idIdx]).split('.')[0].trim() === searchId && searchId !== "") {
              sheet.deleteRow(i + 1);
              deletedCount++;
            }
          }
        }
        SpreadsheetApp.flush();
        return createJsonResponse({ status: "success", deleted: deletedCount });
      }
    }

    // --- บันทึก/อัปเดตข้อมูลปกติ ---
    var sheet = ss.getSheetByName(action);
    if (!sheet) return createJsonResponse({ error: "Sheet not found: " + action });

    var range = sheet.getDataRange();
    var values = range.getValues();
    var headers = values[0].map(function(h) { return h.toString().trim().toLowerCase(); });
    
    var searchId = String(data.id || data.emp_id || data.ID || "").trim();
    var existingRowIdx = -1;
    var idColIdx = headers.indexOf("id");
    if (idColIdx === -1) idColIdx = 0;

    for (var i = 1; i < values.length; i++) {
      if (String(values[i][idColIdx]).split('.')[0].trim() === searchId && searchId !== "") {
        existingRowIdx = i + 1;
        break;
      }
    }

    var normData = {};
    for (var k in data) { normData[k.toLowerCase().trim()] = data[k]; }
    
    var aliasMap = {
      "emp_id": ["id", "emp_id", "รหัสพนักงาน"],
      "full_name": ["name", "full_name", "ชื่อ-นามสกุล"],
      "loan": ["studentloan", "loan", "กยศ", "เงินกู้"]
    };

    var newRowData = values[0].map(function(headerName, colIdx) {
      var h = headerName.toString().trim().toLowerCase();
      if (colIdx === idColIdx && searchId) return searchId;

      var val = normData[h];
      if (val === undefined && aliasMap[h]) {
        for (var a = 0; a < aliasMap[h].length; a++) {
          if (normData[aliasMap[h][a]] !== undefined) {
            val = normData[aliasMap[h][a]];
            break;
          }
        }
      }
      if (val === undefined || val === null) return (existingRowIdx > -1) ? values[existingRowIdx-1][colIdx] : "";
      return (typeof val === 'object') ? JSON.stringify(val) : val;
    });

    if (existingRowIdx > -1) {
      sheet.getRange(existingRowIdx, 1, 1, newRowData.length).setValues([newRowData]);
    } else {
      sheet.appendRow(newRowData);
    }

    SpreadsheetApp.flush();
    return createJsonResponse({ status: "success", id: searchId });
  } catch (err) {
    return createJsonResponse({ error: "POST_ERROR", message: err.toString() });
  }
}

function getDataFromSheet(ss, sheetName) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) return createJsonResponse([]);
  var range = sheet.getDataRange();
  var values = range.getValues();
  if (values.length < 2) return createJsonResponse([]);
  
  var headers = values[0];
  var results = [];
  var timeZone = ss.getSpreadsheetTimeZone();
  
  for (var i = 1; i < values.length; i++) {
    var obj = {};
    for (var j = 0; j < headers.length; j++) {
      var val = values[i][j];
      var hName = headers[j].toString().trim();
      if (val instanceof Date) {
        if (val.getFullYear() <= 1900 || hName.toLowerCase().indexOf('check') > -1) {
           val = Utilities.formatDate(val, timeZone, "HH:mm");
        } else {
           val = Utilities.formatDate(val, timeZone, "yyyy-MM-dd");
        }
      }
      obj[hName] = val;
    }
    results.push(obj);
  }
  return createJsonResponse(results);
}

function createJsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
