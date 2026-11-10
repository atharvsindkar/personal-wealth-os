package com.personalwealthos.app.ui.theme

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

@Composable
fun neoBorderColor(): Color = if (isSystemInDarkTheme()) Color(0xCCE2E8F0) else BorderLight

@Composable
fun neoShadowColor(): Color = if (isSystemInDarkTheme()) AcidLime else BorderLight

@Composable
fun neoGlassColor(): Color = if (isSystemInDarkTheme()) SurfaceDark else SurfaceLight

/**
 * Ambient Neo-Glass mesh gradient canvas with subtle glowing orbs.
 */
@Composable
fun NeoMeshBackground(
    modifier: Modifier = Modifier,
    content: @Composable BoxScope.() -> Unit
) {
    val isDark = isSystemInDarkTheme()
    val baseBg = if (isDark) BgDark else BgLight

    val orbBrush1 = Brush.radialGradient(
        colors = listOf(
            if (isDark) AcidLime.copy(alpha = 0.16f) else AcidLime.copy(alpha = 0.34f),
            Color.Transparent
        ),
        center = Offset(140f, 180f),
        radius = 520f
    )
    val orbBrush2 = Brush.radialGradient(
        colors = listOf(
            if (isDark) AccentSky.copy(alpha = 0.18f) else AccentSky.copy(alpha = 0.32f),
            Color.Transparent
        ),
        center = Offset(920f, 340f),
        radius = 560f
    )
    val orbBrush3 = Brush.radialGradient(
        colors = listOf(
            if (isDark) VioletPop.copy(alpha = 0.15f) else AmberGold.copy(alpha = 0.24f),
            Color.Transparent
        ),
        center = Offset(300f, 1550f),
        radius = 650f
    )

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(baseBg)
            .background(orbBrush1)
            .background(orbBrush2)
            .background(orbBrush3),
        content = content
    )
}

/**
 * Neo-Glass Brutalist Card: translucent frosted glass fill + bold 2dp border + hard offset shadow.
 */
@Composable
fun NeoGlassCard(
    modifier: Modifier = Modifier,
    containerColor: Color? = null,
    shadowColor: Color? = null,
    borderColor: Color? = null,
    cornerRadius: Dp = 18.dp,
    shadowOffset: Dp = 4.dp,
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit
) {
    val resolvedContainer = containerColor ?: neoGlassColor()
    val resolvedShadow = shadowColor ?: neoShadowColor()
    val resolvedBorder = borderColor ?: neoBorderColor()
    val shape = RoundedCornerShape(cornerRadius)

    Box(
        modifier = modifier
            .padding(end = shadowOffset, bottom = shadowOffset)
    ) {
        // Hard Brutalist Offset Shadow Layer
        Box(
            modifier = Modifier
                .matchParentSize()
                .offset(x = shadowOffset, y = shadowOffset)
                .clip(shape)
                .background(resolvedShadow)
        )

        // Foreground Translucent Glass Container
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .clip(shape)
                .background(
                    Brush.verticalGradient(
                        listOf(
                            resolvedContainer.copy(alpha = (resolvedContainer.alpha + 0.12f).coerceAtMost(0.95f)),
                            resolvedContainer
                        )
                    )
                )
                .border(BorderStroke(2.dp, resolvedBorder), shape)
                .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier)
                .padding(16.dp),
            content = content
        )
    }
}

@Composable
fun NeoBrutalButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    icon: ImageVector? = null,
    containerColor: Color = AcidLime,
    contentColor: Color = AcidLimeInk,
    enabled: Boolean = true
) {
    val shape = RoundedCornerShape(14.dp)
    val borderCol = neoBorderColor()

    Box(
        modifier = modifier
            .padding(end = 3.dp, bottom = 3.dp)
    ) {
        if (enabled) {
            Box(
                modifier = Modifier
                    .matchParentSize()
                    .offset(x = 3.dp, y = 3.dp)
                    .clip(shape)
                    .background(BorderLight)
            )
        }
        Surface(
            onClick = onClick,
            enabled = enabled,
            shape = shape,
            color = if (enabled) containerColor else containerColor.copy(alpha = 0.45f),
            border = BorderStroke(2.dp, borderCol),
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 14.dp, vertical = 11.dp),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                if (icon != null) {
                    Icon(
                        imageVector = icon,
                        contentDescription = null,
                        tint = contentColor,
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                }
                Text(
                    text = text.uppercase(),
                    color = contentColor,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Black,
                    letterSpacing = 0.6.sp
                )
            }
        }
    }
}

@Composable
fun NeoBadge(
    text: String,
    bgColor: Color = AcidLime,
    textColor: Color = AcidLimeInk
) {
    val shape = RoundedCornerShape(8.dp)
    Box(
        modifier = Modifier
            .clip(shape)
            .background(bgColor)
            .border(1.5.dp, neoBorderColor(), shape)
            .padding(horizontal = 8.dp, vertical = 3.dp)
    ) {
        Text(
            text = text.uppercase(),
            fontFamily = FontFamily.Monospace,
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            color = textColor
        )
    }
}

@Composable
fun NeoFilterPill(
    label: String,
    selected: Boolean,
    onClick: () -> Unit
) {
    val shape = RoundedCornerShape(10.dp)
    val bg = if (selected) AcidLime else neoGlassColor()
    val fg = if (selected) AcidLimeInk else MaterialTheme.colorScheme.onSurface

    Box(
        modifier = Modifier
            .clip(shape)
            .background(bg)
            .border(BorderStroke(1.5.dp, neoBorderColor()), shape)
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 7.dp)
    ) {
        Text(
            text = label,
            fontSize = 11.sp,
            fontWeight = FontWeight.ExtraBold,
            color = fg
        )
    }
}
