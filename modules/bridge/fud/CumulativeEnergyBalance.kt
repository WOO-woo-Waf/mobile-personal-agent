package com.personal.bridge.fud

import java.time.LocalDate
import kotlin.math.roundToInt

/** Small host-side type matching the Fud AI weight goal enum used by its accumulator. */
enum class WeightGoal { LOSE, MAINTAIN, GAIN }

/** The same kcal/kg constant used by Fud AI's GoalEnergyMath. */
object GoalEnergyMath { const val KILOCALORIES_PER_KILOGRAM = 7_700.0 }

/**
 * Fud AI's cumulative energy balance core, adapted from upstream CumulativeEnergyBalance.kt.
 * It deliberately counts only dates with positive food intake so missing diary dates are not
 * interpreted as fasting or zero-calorie days.
 */
data class CumulativeEnergyBalance(
    val points: List<Pair<LocalDate, Int>>,
    val maintenance: Int,
    val remainingToGoal: Int?,
) {
    val total: Int get() = points.lastOrNull()?.second ?: 0
    val equivalentKg: Double get() = equivalentKg(total)
    val daysCounted: Int get() = points.size

    companion object {
        fun equivalentKg(total: Int): Double = total / GoalEnergyMath.KILOCALORIES_PER_KILOGRAM

        fun build(
            dailyCalories: List<Pair<LocalDate, Int>>,
            maintenance: Int,
            goal: WeightGoal,
            currentKg: Double?,
            goalKg: Double?,
            maintenanceByDay: Map<LocalDate, Int> = emptyMap(),
        ): CumulativeEnergyBalance {
            var running = 0
            var sum = 0
            val points = dailyCalories.filter { it.second > 0 }.sortedBy { it.first }.map { (date, calories) ->
                val estimate = maintenanceByDay[date] ?: maintenance
                sum += estimate
                running += estimate - calories
                date to running
            }
            val kgToGo = when {
                currentKg == null || goalKg == null -> null
                goal == WeightGoal.LOSE -> currentKg - goalKg
                goal == WeightGoal.GAIN -> goalKg - currentKg
                else -> null
            }
            val remaining = kgToGo?.takeIf { it > 0 }?.let { (it * GoalEnergyMath.KILOCALORIES_PER_KILOGRAM).roundToInt() }
            return CumulativeEnergyBalance(points, if (points.isEmpty()) maintenance else sum / points.size, remaining)
        }
    }
}

data class FudEnergySummary(val totalDeficitKcal: Int, val equivalentKg: Double, val countedDays: Int, val avgExpenditure: Int)

/** JVM entrypoint called from the Java bridge's today/week statistics paths. */
object FudStats {
    @JvmStatic
    fun energySummary(intakeByEpochDay: List<Pair<Long, Int>>, expenditureByEpochDay: List<Pair<Long, Int>>): FudEnergySummary {
        val calories = intakeByEpochDay.map { LocalDate.ofEpochDay(it.first) to it.second }
        val maintenance = expenditureByEpochDay.associate { LocalDate.ofEpochDay(it.first) to it.second }
        val result = CumulativeEnergyBalance.build(
            dailyCalories = calories,
            maintenance = 0,
            goal = WeightGoal.MAINTAIN,
            currentKg = null,
            goalKg = null,
            maintenanceByDay = maintenance,
        )
        return FudEnergySummary(result.total, result.equivalentKg, result.daysCounted, result.maintenance)
    }
}
