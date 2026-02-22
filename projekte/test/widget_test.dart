import 'package:flutter_test/flutter_test.dart';
import 'package:hardware_tracker/main.dart';

void main() {
  testWidgets('App startet und zeigt Hardware-Komponenten', (WidgetTester tester) async {
    await tester.pumpWidget(HardwareTrackerApp());
    expect(find.text('Deine Hardware-Komponenten'), findsOneWidget);
    expect(find.text('AMD Ryzen 7 5800X'), findsOneWidget);
    expect(find.text('NVIDIA RTX 3080'), findsOneWidget);
    expect(find.text('32GB DDR4'), findsOneWidget);
  });

  testWidgets('Komponente hinzufügen funktioniert', (WidgetTester tester) async {
    await tester.pumpWidget(HardwareTrackerApp());
    await tester.tap(find.byTooltip('Komponente hinzufügen'));
    await tester.pumpAndSettle();
    await tester.enterText(find.byType(TextField), 'Test-Komponente');
    await tester.tap(find.text('Hinzufügen'));
    await tester.pumpAndSettle();
    expect(find.text('Test-Komponente'), findsOneWidget);
  });
}
