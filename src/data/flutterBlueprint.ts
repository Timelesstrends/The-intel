import { DartFileInfo } from '../types';

export const FLUTTER_BLUEPRINT_FILES: DartFileInfo[] = [
  {
    fileName: 'user_profile.dart',
    filePath: 'lib/domain/models/user_profile.dart',
    description: 'Clean Architecture model representing the authenticated trader profile. Includes Hive fields and JSON serialization.',
    code: `import 'package:hive/hive.dart';

part 'user_profile.g.dart';

@HiveType(typeId: 0)
class UserProfile extends HiveObject {
  @HiveField(0)
  final String userId;

  @HiveField(1)
  final String name;

  @HiveField(2)
  final String email;

  @HiveField(3)
  final String experienceLevel; // Beginner, Intermediate, Professional, Elite

  @HiveField(4)
  final String tradingStyle;    // Day Trader, Swing Trader, Scalper, Position

  @HiveField(5)
  final String preferredMarket; // Crypto, Forex, Equities, Options, Futures

  UserProfile({
    required this.userId,
    required this.name,
    required this.email,
    required this.experienceLevel,
    required this.tradingStyle,
    required this.preferredMarket,
  });

  UserProfile copyWith({
    String? userId,
    String? name,
    String? email,
    String? experienceLevel,
    String? tradingStyle,
    String? preferredMarket,
  }) {
    return UserProfile(
      userId: userId ?? this.userId,
      name: name ?? this.name,
      email: email ?? this.email,
      experienceLevel: experienceLevel ?? this.experienceLevel,
      tradingStyle: tradingStyle ?? this.tradingStyle,
      preferredMarket: preferredMarket ?? this.preferredMarket,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'userId': userId,
      'name': name,
      'email': email,
      'experienceLevel': experienceLevel,
      'tradingStyle': tradingStyle,
      'preferredMarket': preferredMarket,
    };
  }

  factory UserProfile.fromJson(Map<String, dynamic> json) {
    return UserProfile(
      userId: json['userId'] ?? '',
      name: json['name'] ?? '',
      email: json['email'] ?? '',
      experienceLevel: json['experienceLevel'] ?? 'Beginner',
      tradingStyle: json['tradingStyle'] ?? 'Day Trader',
      preferredMarket: json['preferredMarket'] ?? 'Equities',
    );
  }
}`
  },
  {
    fileName: 'check_in.dart',
    filePath: 'lib/domain/models/check_in.dart',
    description: 'Domain and database persistence model for the Daily Readiness Check-In scoring logs.',
    code: `import 'package:hive/hive.dart';

part 'check_in.g.dart';

@HiveType(typeId: 1)
class CheckIn extends HiveObject {
  @HiveField(0)
  final String id;

  @HiveField(1)
  final String userId;

  @HiveField(2)
  final DateTime date;

  @HiveField(3)
  final int sleepQuality; // 1-10

  @HiveField(4)
  final int stressLevel; // 1-10

  @HiveField(5)
  final int urgeToTrade; // 1-10

  @HiveField(6)
  final int readinessScore; // 0-100

  @HiveField(7)
  final String statusColor; // Green, Yellow, Red

  @HiveField(8)
  final String explanation;

  CheckIn({
    required this.id,
    required this.userId,
    required this.date,
    required this.sleepQuality,
    required this.stressLevel,
    required this.urgeToTrade,
    required this.readinessScore,
    required this.statusColor,
    required this.explanation,
  });

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'userId': userId,
      'date': date.toIso8601String(),
      'sleepQuality': sleepQuality,
      'stressLevel': stressLevel,
      'urgeToTrade': urgeToTrade,
      'readinessScore': readinessScore,
      'statusColor': statusColor,
      'explanation': explanation,
    };
  }

  factory CheckIn.fromJson(Map<String, dynamic> json) {
    return CheckIn(
      id: json['id'] ?? '',
      userId: json['userId'] ?? '',
      date: DateTime.parse(json['date']),
      sleepQuality: json['sleepQuality'] ?? 5,
      stressLevel: json['stressLevel'] ?? 5,
      urgeToTrade: json['urgeToTrade'] ?? 5,
      readinessScore: json['readinessScore'] ?? 50,
      statusColor: json['statusColor'] ?? 'Yellow',
      explanation: json['explanation'] ?? '',
    );
  }
}`
  },
  {
    fileName: 'trade.dart',
    filePath: 'lib/domain/models/trade.dart',
    description: 'Trading journal entity incorporating financial fields and deep psychological data.',
    code: `import 'package:hive/hive.dart';

part 'trade.g.dart';

@HiveType(typeId: 2)
class Trade extends HiveObject {
  @HiveField(0)
  final String tradeId;

  @HiveField(1)
  final String userId;

  @HiveField(2)
  final String asset;

  @HiveField(3)
  final String direction; // Buy, Sell

  @HiveField(4)
  final double profitLoss;

  @HiveField(5)
  final String riskReward;

  @HiveField(6)
  final String emotionBefore; // Calm, Confident, Stressed, Fearful, Angry, etc.

  @HiveField(7)
  final String emotionAfter;

  @HiveField(8)
  final bool ruleFollowed;

  @HiveField(9)
  final String notes;

  @HiveField(10)
  final DateTime createdAt;

  Trade({
    required this.tradeId,
    required this.userId,
    required this.asset,
    required this.direction,
    required this.profitLoss,
    required this.riskReward,
    required this.emotionBefore,
    required this.emotionAfter,
    required this.ruleFollowed,
    required this.notes,
    required this.createdAt,
  });

  Map<String, dynamic> toJson() => {
    'tradeId': tradeId,
    'userId': userId,
    'asset': asset,
    'direction': direction,
    'profitLoss': profitLoss,
    'riskReward': riskReward,
    'emotionBefore': emotionBefore,
    'emotionAfter': emotionAfter,
    'ruleFollowed': ruleFollowed,
    'notes': notes,
    'createdAt': createdAt.toIso8601String(),
  };

  factory Trade.fromJson(Map<String, dynamic> json) => Trade(
    tradeId: json['tradeId'] ?? '',
    userId: json['userId'] ?? '',
    asset: json['asset'] ?? '',
    direction: json['direction'] ?? 'Buy',
    profitLoss: (json['profitLoss'] as num).toDouble(),
    riskReward: json['riskReward'] ?? '1:1',
    emotionBefore: json['emotionBefore'] ?? 'Calm',
    emotionAfter: json['emotionAfter'] ?? 'Calm',
    ruleFollowed: json['ruleFollowed'] ?? true,
    notes: json['notes'] ?? '',
    createdAt: DateTime.parse(json['createdAt']),
  );
}`
  },
  {
    fileName: 'scoring_service.dart',
    filePath: 'lib/data/services/scoring_service.dart',
    description: 'Behavioral science scoring engine implementation. Weighted matrix evaluating psychological trading suitability.',
    code: `class ReadinessScoringEngine {
  static const int maxSegmentScore = 10;

  /// Evaluates sleep quality, stress indices and urge baseline to return precise ratings
  static Map<String, dynamic> calculateScore({
    required int sleepQuality, // 1-10 (high is good)
    required int stressLevel,  // 1-10 (high is bad)
    required int urgeToTrade,  // 1-10 (high is bad)
  }) {
    // Check parameters clamp
    final double sleepPart = sleepQuality * 10.0;       // 10 to 100 points
    final double stressPart = (11 - stressLevel) * 10.0; // 10 to 100 points
    final double urgePart = (11 - urgeToTrade) * 10.0;   // 10 to 100 points

    // Weight allocation: Sleep 30%, Stress 35%, Urge 35%
    final double weightedScore = (sleepPart * 0.30) + (stressPart * 0.35) + (urgePart * 0.35);
    final int score = weightedScore.round().clamp(0, 100);

    String statusColor;
    String explanation;

    if (score >= 80) {
      statusColor = 'Green';
      explanation = 'Your psychological metrics are fully optimized. You are in a stable, focused state to trade today. Execute your edge.';
    } else if (score >= 50) {
      statusColor = 'Yellow';
      explanation = 'Proceed with caution. Elevated stress or minor fatigue registered. Reduce sizing or limit trading setups.';
    } else {
      statusColor = 'Red';
      explanation = 'High behavioral risk detected. Your emotional defense layers are severely degraded. You should avoid trading entirely today to protect capital.';
    }

    return {
      'score': score,
      'statusColor': statusColor,
      'explanation': explanation,
    };
  }
}`
  },
  {
    fileName: 'bci_service.dart',
    filePath: 'lib/data/services/bci_service.dart',
    description: 'Calculation logic for the Behavioral Consistency Index (BCI), assessing strict discipline over trade count.',
    code: `import '../../../domain/models/check_in.dart';
import '../../../domain/models/trade.dart';

class BciService {
  /// Calculates behavioral discipline metric from 0 to 100
  static int calculateIndex({
    required List<CheckIn> checkIns,
    required List<Trade> trades,
    required int checkInStreak,
  }) {
    if (trades.isEmpty && checkIns.isEmpty) {
      return 100; // Default pristine baseline
    }

    double weightCheckInCompletion = 25.0; // Did checkin occur
    double weightRuleAdherence = 45.0;     // Percentage of rules followed
    double weightEmotionalAwareness = 30.0;// Stable emotional states

    // 1. Check-In Score (based on streak and frequency in past 7 days)
    double checkInComponent = 0.0;
    if (checkIns.isNotEmpty) {
      final double streakBonus = (checkInStreak * 15.0).clamp(0.0, 30.0);
      final double baseComp = (checkIns.length / 5.0).clamp(0.0, 1.0) * 70.0;
      checkInComponent = (baseComp + streakBonus).clamp(0.0, 100.0);
    } else {
      checkInComponent = 0.0;
    }

    // 2. Rule Adherence (Most vital factor)
    double ruleComponent = 100.0;
    if (trades.isNotEmpty) {
      final int rulesFollowed = trades.where((t) => t.ruleFollowed).length;
      ruleComponent = (rulesFollowed / trades.length) * 100.0;
    }

    // 3. Emotional Awareness & Stability (Stable emotions before and after)
    double emotionalComponent = 100.0;
    if (trades.isNotEmpty) {
      int highRiskEmotionsCount = 0;
      for (final trade in trades) {
        if (_isHighRisk(trade.emotionBefore) || _isHighRisk(trade.emotionAfter)) {
          highRiskEmotionsCount++;
        }
      }
      emotionalComponent = ((trades.length - highRiskEmotionsCount) / trades.length) * 100.0;
    }

    final double bci = (checkInComponent * (weightCheckInCompletion / 100.0)) +
                       (ruleComponent * (weightRuleAdherence / 100.0)) +
                       (emotionalComponent * (weightEmotionalAwareness / 100.0));

    return bci.round().clamp(0, 100);
  }

  static bool _isHighRisk(String emotion) {
    const highRisk = ['Angry', 'Frustrated', 'Fearful', 'Stressed', 'Excited'];
    return highRisk.contains(emotion);
  }
}`
  },
  {
    fileName: 'check_in_provider.dart',
    filePath: 'lib/presentation/providers/check_in_provider.dart',
    description: 'Riverpod notifier managing daily readiness status, database caching, and calendar check-in tracking.',
    code: `import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import '../../domain/models/check_in.dart';
import '../../data/services/scoring_service.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:hive/hive.dart';

class CheckInState {
  final List<CheckIn> history;
  final CheckIn? todayCheckIn;
  final bool isLoading;
  final String? errorMessage;
  final int streak;

  CheckInState({
    required this.history,
    this.todayCheckIn,
    this.isLoading = false,
    this.errorMessage,
    required this.streak,
  });

  CheckInState copyWith({
    List<CheckIn>? history,
    CheckIn? todayCheckIn,
    bool? isLoading,
    String? errorMessage,
    int? streak,
  }) {
    return CheckInState(
      history: history ?? this.history,
      todayCheckIn: todayCheckIn ?? this.todayCheckIn,
      isLoading: isLoading ?? this.isLoading,
      errorMessage: errorMessage ?? this.errorMessage,
      streak: streak ?? this.streak,
    );
  }
}

class CheckInNotifier extends StateNotifier<CheckInState> {
  final String _userId;
  final _firestore = FirebaseFirestore.instance;
  late Box<CheckIn> _hiveBox;

  CheckInNotifier(this._userId) : super(CheckInState(history: [], streak: 0)) {
    _init();
  }

  Future<void> _init() async {
    state = state.copyWith(isLoading: true);
    try {
      _hiveBox = await Hive.openBox<CheckIn>('check_ins_$_userId');
      final cachedCheckIns = _hiveBox.values.toList()
        ..sort((a, b) => b.date.compareTo(a.date));

      // Check current streak
      int currentStreak = _calculateStreak(cachedCheckIns);
      CheckIn? today;
      final now = DateTime.now();
      
      final todayMatches = cachedCheckIns.where((c) =>
        c.date.year == now.year &&
        c.date.month == now.month &&
        c.date.day == now.day);
        
      if (todayMatches.isNotEmpty) {
        today = todayMatches.first;
      }

      state = CheckInState(
        history: cachedCheckIns,
        todayCheckIn: today,
        streak: currentStreak,
        isLoading: false,
      );

      // Async fetch Firestore
      _syncFromFirestore();
    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: e.toString());
    }
  }

  Future<void> submitCheckIn({
    required int sleepQuality,
    required int stressLevel,
    required int urgeToTrade,
  }) async {
    state = state.copyWith(isLoading: true);
    try {
      final evaluation = ReadinessScoringEngine.calculateScore(
        sleepQuality: sleepQuality,
        stressLevel: stressLevel,
        urgeToTrade: urgeToTrade,
      );

      final newCheckIn = CheckIn(
        id: const Uuid().v4(),
        userId: _userId,
        date: DateTime.now(),
        sleepQuality: sleepQuality,
        stressLevel: stressLevel,
        urgeToTrade: urgeToTrade,
        readinessScore: evaluation['score'],
        statusColor: evaluation['statusColor'],
        explanation: evaluation['explanation'],
      );

      // Hive Local Buffer
      await _hiveBox.put(newCheckIn.id, newCheckIn);
      
      // Update State
      final updatedHistory = List<CheckIn>.from(state.history)..insert(0, newCheckIn);
      final newStreak = _calculateStreak(updatedHistory);

      state = state.copyWith(
        history: updatedHistory,
        todayCheckIn: newCheckIn,
        streak: newStreak,
        isLoading: false,
      );

      // Firestore persistence
      await _firestore.collection('CheckIns').doc(newCheckIn.id).set(newCheckIn.toJson());
      
      // Update metrics collection
      await _firestore.collection('BehavioralMetrics').doc(_userId).set({
        'userId': _userId,
        'streak': newStreak,
        'updatedAt': FieldValue.serverTimestamp(),
      }, SetOptions(merge: true));

    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: e.toString());
    }
  }

  int _calculateStreak(List<CheckIn> history) {
    if (history.isEmpty) return 0;
    int currentStreak = 0;
    final now = DateTime.now();
    DateTime checkDate = DateTime(now.year, now.month, now.day);
    
    // Convert to target date only
    final uniqueDates = history.map((c) => DateTime(c.date.year, c.date.month, c.date.day)).toSet();

    while (uniqueDates.contains(checkDate)) {
      currentStreak++;
      checkDate = checkDate.subtract(const Duration(days: 1));
    }
    
    // If not checked today, check yesterday to persist streak
    if (currentStreak == 0) {
      checkDate = DateTime(now.year, now.month, now.day).subtract(const Duration(days: 1));
      while (uniqueDates.contains(checkDate)) {
        currentStreak++;
        checkDate = checkDate.subtract(const Duration(days: 1));
      }
    }

    return currentStreak;
  }

  Future<void> _syncFromFirestore() async {
    try {
      final snapshot = await _firestore
          .collection('CheckIns')
          .where('userId', isEqualTo: _userId)
          ..get();

      for (var doc in snapshot.docs) {
        final checkIn = CheckIn.fromJson(doc.data());
        await _hiveBox.put(checkIn.id, checkIn);
      }
      
      final remoteCheckIns = _hiveBox.values.toList()
        ..sort((a, b) => b.date.compareTo(a.date));
        
      state = state.copyWith(
        history: remoteCheckIns,
        streak: _calculateStreak(remoteCheckIns),
      );
    } catch (_) {
      // Offline support fallback
    }
  }
}

final checkInProvider = StateNotifierProvider.family<CheckInNotifier, CheckInState, String>((ref, userId) {
  return CheckInNotifier(userId);
});`
  },
  {
    fileName: 'trade_provider.dart',
    filePath: 'lib/presentation/providers/trade_provider.dart',
    description: 'Trade State Notifier. Standardizes journal inputs, detects and prompts post-loss intervention, triggers countdown timer.',
    code: `import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import '../../domain/models/trade.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:hive/hive.dart';

class TradeState {
  final List<Trade> trades;
  final bool isLoading;
  final String? errorMessage;
  final Trade? lastRecordedLoss; // Active trigger for intervention system

  TradeState({
    required this.trades,
    this.isLoading = false,
    this.errorMessage,
    this.lastRecordedLoss,
  });

  TradeState copyWith({
    List<Trade>? trades,
    bool? isLoading,
    String? errorMessage,
    Trade? lastRecordedLoss,
    bool clearLoss = false,
  }) {
    return TradeState(
      trades: trades ?? this.trades,
      isLoading: isLoading ?? this.isLoading,
      errorMessage: errorMessage ?? this.errorMessage,
      lastRecordedLoss: clearLoss ? null : (lastRecordedLoss ?? this.lastRecordedLoss),
    );
  }
}

class TradeNotifier extends StateNotifier<TradeState> {
  final String _userId;
  final _firestore = FirebaseFirestore.instance;
  late Box<Trade> _hiveBox;

  TradeNotifier(this._userId) : super(TradeState(trades: [])) {
    _init();
  }

  Future<void> _init() async {
    try {
      _hiveBox = await Hive.openBox<Trade>('trades_$_userId');
      final cachedTrades = _hiveBox.values.toList()
        ..sort((a, b) => b.createdAt.compareTo(a.createdAt));

      state = TradeState(trades: cachedTrades);
      _syncFromFirestore();
    } catch (e) {
      state = state.copyWith(errorMessage: e.toString());
    }
  }

  Future<void> addTrade({
    required String asset,
    required String direction,
    required double profitLoss,
    required String riskReward,
    required String emotionBefore,
    required String emotionAfter,
    required bool ruleFollowed,
    required String notes,
  }) async {
    state = state.copyWith(isLoading: true);
    try {
      final newTrade = Trade(
        tradeId: const Uuid().v4(),
        userId: _userId,
        asset: asset,
        direction: direction,
        profitLoss: profitLoss,
        riskReward: riskReward,
        emotionBefore: emotionBefore,
        emotionAfter: emotionAfter,
        ruleFollowed: ruleFollowed,
        notes: notes,
        createdAt: DateTime.now(),
      );

      await _hiveBox.put(newTrade.tradeId, newTrade);
      final updatedTrades = List<Trade>.from(state.trades)..insert(0, newTrade);

      // Check for intervention trigger: profitLoss is negative
      Trade? lossTrigger = profitLoss < 0 ? newTrade : null;

      state = state.copyWith(
        trades: updatedTrades,
        lastRecordedLoss: lossTrigger,
        isLoading: false,
      );

      // Sync Firestore
      await _firestore.collection('Trades').doc(newTrade.tradeId).set(newTrade.toJson());

    } catch (e) {
      state = state.copyWith(isLoading: false, errorMessage: e.toString());
    }
  }

  void dismissIntervention() {
    state = state.copyWith(clearLoss: true);
  }

  Future<void> _syncFromFirestore() async {
    try {
      final snapshot = await _firestore
          .collection('Trades')
          .where('userId', isEqualTo: _userId)
          .get();

      for (var doc in snapshot.docs) {
        final trade = Trade.fromJson(doc.data());
        await _hiveBox.put(trade.tradeId, trade);
      }
      
      final synced = _hiveBox.values.toList()
        ..sort((a, b) => b.createdAt.compareTo(a.createdAt));
      state = state.copyWith(trades: synced);
    } catch (_) {}
  }
}

final tradesProvider = StateNotifierProvider.family<TradeNotifier, TradeState, String>((ref, userId) {
  return TradeNotifier(userId);
});`
  },
  {
    fileName: 'cooldown_provider.dart',
    filePath: 'lib/presentation/providers/cooldown_provider.dart',
    description: 'Background cooldown state tracker. Manages tick timer, status, stream updates, and system-wide action locks during emotional cool-off.',
    code: `import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class CooldownState {
  final int secondsRemaining;
  final bool isActive;

  CooldownState({required this.secondsRemaining, required this.isActive});

  String get formattedTime {
    final minutes = (secondsRemaining / 60).floor().toString().padLeft(2, '0');
    final seconds = (secondsRemaining % 60).toString().padLeft(2, '0');
    return '$minutes:$seconds';
  }
}

class CooldownNotifier extends StateNotifier<CooldownState> {
  Timer? _timer;

  CooldownNotifier() : super(CooldownState(secondsRemaining: 0, isActive: false));

  void startCooldown(int minutes) {
    _timer?.cancel();
    state = CooldownState(secondsRemaining: minutes * 60, isActive: true);

    _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
      if (state.secondsRemaining <= 1) {
        timer.cancel();
        state = CooldownState(secondsRemaining: 0, isActive: false);
      } else {
        state = CooldownState(
          secondsRemaining: state.secondsRemaining - 1,
          isActive: true,
        );
      }
    });
  }

  void cancelCooldown() {
    _timer?.cancel();
    state = CooldownState(secondsRemaining: 0, isActive: false);
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }
}

final cooldownProvider = StateNotifierProvider<CooldownNotifier, CooldownState>((ref) {
  return CooldownNotifier();
});`
  },
  {
    fileName: 'README.md',
    filePath: 'flutter_project/README.md',
    description: 'Comprehensive architect briefing, architecture charts, directory layouts, and runtime environment compiling steps.',
    code: `# TradeMind - Flutter Behavioral Control System

A high-integrity production-ready mobile application in Flutter designed to guard traders from behavioral leakage: revenge trading, emotional overreach, and impulsive capital drawdowns.

## Architecture

TradeMind strictly adopts **domain-driven Clean Architecture** with feature-focused components. There is a complete segregation of concerns:

\`\`\`
lib/
├── main.dart
├── core/
│   ├── theme/          # Fintech Obsidian styling paradigms
│   └── values/         # Color palettes & typography presets
├── domain/
│   ├── models/         # Solid immutable schemas with Hive annotations
│   └── repositories/   # Abstract boundary models
└── data/
    ├── services/       # Scoring, BCI calculus, and math engines
    └── datasources/    # Hive Caches + Firestore Synchronizers
└── presentation/
    ├── providers/      # Riverpod fine-tuned reactive states
    └── screens/        # Dark-first fluid screens and graphs
\`\`\`

## High-Fidelity Features

1. **Authentication Gate**: Built with Firebase Auth supporting secure profile metadata extraction.
2. **Behavioral Scoring Matrix**: Leverages sleep, stress, and trade urge weighted parameters to assign strict Green, Yellow, or Red pass/block levels.
3. **Journal Engine**: Tracks direction, asset, P&L, risk ratios, rules adherence, and logs pre/post mental postures (mood state).
4. **Post-Loss Intervention Module**: Automatic event hook catching losing trades, immediately routing users to an emotional validation panel and activating a 15-minute cool-off countdown.
5. **Behavioral Consistency Index (BCI)**: Real-time mathematical scoring matrix analyzing check-in continuity, rule adherence, and emotional variance to assign discipline values.

## Initializing dependencies

Execute within standard Flutter Workspace:
\`\`\`bash
flutter pub get
flutter pub run build_runner build --delete-conflicting-outputs
flutter run
\`\`\`
`
  }
];
