//+------------------------------------------------------------------+
//|                                               TheIntelShield.mq4 |
//|                     Copyright 2026, The Intel Capital Guard      |
//|         Real-time Behavioral & Pre-News Volatility Lock EA (MT4) |
//+------------------------------------------------------------------+
#property copyright "The Intel"
#property link      "http://localhost:3000"
#property version   "2.00"
#property strict

input string ApiUrl             = "http://localhost:3000/api/lock-status"; // Your deployed app /api/lock-status URL
input string UserId             = "u_guest";                               // Copy User ID from Settings -> Exchange Link
input string BridgeToken        = "";                                      // HMAC Bridge Token from Export Shield EA modal
input int    PollSeconds        = 3;                                       // Poll interval (seconds)
input bool   CloseOpenPositions = true;                                    // Close open market orders when locked
input bool   DeletePendingOrders= true;                                    // Delete pending limit/stop orders when locked
input bool   HaltExpertOnLock   = false;                                   // Keep running to display unlock timer unless true

datetime g_lastPoll = 0;
bool     g_isLocked = false;
string   g_lockReason = "";

int OnInit()
{
   EventSetTimer(MathMax(1, PollSeconds));
   Print("[The Intel Shield MT4] Armed. Polling: ", ApiUrl, " for userId=", UserId);
   PollLockState();
   return(INIT_SUCCEEDED);
}

void OnDeinit(const int reason)
{
   EventKillTimer();
   Comment("");
}

void OnTimer()
{
   PollLockState();
}

void OnTick()
{
   datetime now = TimeCurrent();
   if(now - g_lastPoll >= PollSeconds)
   {
      PollLockState();
   }
   if(g_isLocked && (CloseOpenPositions || DeletePendingOrders))
   {
      EnforceTerminalLockdownMT4();
   }
}

void PollLockState()
{
   g_lastPoll = TimeCurrent();
   char post[], result[];
   string headers;
   string url = ApiUrl + "?userId=" + UserId + (StringLen(BridgeToken) > 0 ? "&token=" + BridgeToken : "");

   ResetLastError();
   int res = WebRequest("GET", url, "", NULL, 3000, post, 0, result, headers);
   if(res == -1)
   {
      int err = GetLastError();
      Comment(StringFormat("The Intel Shield [WebRequest Error %d]\nAdd URL in Tools -> Options -> Expert Advisors:\n%s", err, ApiUrl));
      return;
   }

   string body = CharArrayToString(result);
   bool lockedNow = (StringFind(body, "\"locked\":true") != -1);

   g_isLocked = lockedNow;
   if(lockedNow)
   {
      g_lockReason = ExtractJsonField(body, "reason");
      string remStr = ExtractJsonNumeric(body, "remainingSeconds");
      Comment(StringFormat("THE INTEL SHIELD: TERMINAL LOCKED (%ss remaining)\nReason: %s\nOrders protected.", remStr, g_lockReason));
      EnforceTerminalLockdownMT4();
      if(HaltExpertOnLock)
      {
         ExpertRemove();
      }
   }
   else
   {
      Comment("The Intel Shield [MT4]: ARMED & NOMINAL\nAccount unlocked. Behavioral & Macro Volatility Guard standing by.");
   }
}

void EnforceTerminalLockdownMT4()
{
   for(int i = OrdersTotal() - 1; i >= 0; i--)
   {
      if(!OrderSelect(i, SELECT_BY_POS, MODE_TRADES)) continue;
      int type = OrderType();
      int ticket = OrderTicket();
      double lots = OrderLots();
      string sym = OrderSymbol();

      if(CloseOpenPositions && (type == OP_BUY || type == OP_SELL))
      {
         double closePrice = (type == OP_BUY) ? MarketInfo(sym, MODE_BID) : MarketInfo(sym, MODE_ASK);
         if(!OrderClose(ticket, lots, closePrice, 10, clrRed))
         {
            Print("[The Intel Shield MT4] Failed closing order #", ticket, " Err=", GetLastError());
         }
         else
         {
            Print("[The Intel Shield MT4] Closed order #", ticket, " due to active lockout.");
         }
      }
      else if(DeletePendingOrders && type > OP_SELL)
      {
         if(!OrderDelete(ticket, clrRed))
         {
            Print("[The Intel Shield MT4] Failed deleting pending order #", ticket, " Err=", GetLastError());
         }
         else
         {
            Print("[The Intel Shield MT4] Deleted pending order #", ticket, " due to active lockout.");
         }
      }
   }
}

string ExtractJsonField(const string json, const string key)
{
   string pattern = "\"" + key + "\":\"";
   int start = StringFind(json, pattern);
   if(start == -1) return "Behavioral / News Volatility Lock";
   start += StringLen(pattern);
   int end = StringFind(json, "\"", start);
   if(end == -1) return "Behavioral / News Volatility Lock";
   return StringSubstr(json, start, end - start);
}

string ExtractJsonNumeric(const string json, const string key)
{
   string pattern = "\"" + key + "\":";
   int start = StringFind(json, pattern);
   if(start == -1) return "0";
   start += StringLen(pattern);
   int endComma = StringFind(json, ",", start);
   int endBrace = StringFind(json, "}", start);
   int end = (endComma != -1 && (endBrace == -1 || endComma < endBrace)) ? endComma : endBrace;
   if(end == -1) return "0";
   return StringSubstr(json, start, end - start);
}
//+------------------------------------------------------------------+
