//+------------------------------------------------------------------+
//|                                               TheIntelShield.mq5 |
//|                     Copyright 2026, The Intel Capital Guard      |
//|         Real-time Behavioral & Pre-News Volatility Lock EA (MT5) |
//+------------------------------------------------------------------+
#property copyright "The Intel"
#property link      "http://localhost:3000"
#property version   "2.00"
#property strict

#include <Trade\Trade.mqh>
CTrade intelTrade;

input string ApiUrl             = "http://localhost:3000/api/lock-status"; // Your deployed app /api/lock-status URL
input string UserId             = "u_guest";                               // Copy User ID from Settings -> Exchange Link
input string BridgeToken        = "";                                      // HMAC Bridge Token from Export Shield EA modal
input int    PollSeconds        = 3;                                       // Poll interval (seconds)
input bool   CloseOpenPositions = true;                                    // Close open positions when locked
input bool   DeletePendingOrders= true;                                    // Cancel pending orders when locked
input bool   HaltExpertOnLock   = false;                                   // Keep running to display unlock timer unless true

datetime g_lastPoll = 0;
bool     g_isLocked = false;
string   g_lockReason = "";

int OnInit()
{
   EventSetTimer(MathMax(1, PollSeconds));
   Print("[The Intel Shield MT5] Armed. Polling: ", ApiUrl, " for userId=", UserId);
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
      EnforceTerminalLockdown();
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

   string body = CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8);
   bool lockedNow = (StringFind(body, "\"locked\":true") != -1);

   g_isLocked = lockedNow;
   if(lockedNow)
   {
      g_lockReason = ExtractJsonField(body, "reason");
      string remStr = ExtractJsonNumeric(body, "remainingSeconds");
      Comment(StringFormat("THE INTEL SHIELD: TERMINAL LOCKED (%ss remaining)\nReason: %s\nNew entries blocked & positions protected.", remStr, g_lockReason));
      EnforceTerminalLockdown();
      if(HaltExpertOnLock)
      {
         ExpertRemove();
      }
   }
   else
   {
      Comment("The Intel Shield [MT5]: ARMED & NOMINAL\nAccount unlocked. Behavioral & Macro Volatility Guard standing by.");
   }
}

void EnforceTerminalLockdown()
{
   if(CloseOpenPositions)
   {
      for(int i = PositionsTotal() - 1; i >= 0; i--)
      {
         ulong ticket = PositionGetTicket(i);
         if(ticket > 0)
         {
            if(!intelTrade.PositionClose(ticket))
            {
               Print("[The Intel Shield] Failed to close position #", ticket, " Err=", GetLastError());
            }
            else
            {
               Print("[The Intel Shield] Closed position #", ticket, " due to active lockout.");
            }
         }
      }
   }

   if(DeletePendingOrders)
   {
      for(int i = OrdersTotal() - 1; i >= 0; i--)
      {
         ulong orderTicket = OrderGetTicket(i);
         if(orderTicket > 0)
         {
            if(!intelTrade.OrderDelete(orderTicket))
            {
               Print("[The Intel Shield] Failed to cancel pending order #", orderTicket, " Err=", GetLastError());
            }
            else
            {
               Print("[The Intel Shield] Cancelled pending order #", orderTicket, " due to active lockout.");
            }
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
