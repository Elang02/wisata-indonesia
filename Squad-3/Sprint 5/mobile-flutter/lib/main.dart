import 'package:material_ui/material_ui.dart';

import 'data/repositories/package_bundle_repository.dart';
import 'ui/core/app_theme.dart';
import 'ui/features/bundling/view_models/bundling_view_model.dart';
import 'ui/features/bundling/views/main_shell_screen.dart';

void main() {
  final repository = PackageBundleRepository();
  final viewModel = BundlingViewModel(repository: repository);
  runApp(NusantaraGoBundlingApp(viewModel: viewModel));
}

class NusantaraGoBundlingApp extends StatelessWidget {
  const NusantaraGoBundlingApp({super.key, required this.viewModel});

  final BundlingViewModel viewModel;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'NusantaraGo Bundling',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light(),
      home: MainShellScreen(viewModel: viewModel),
    );
  }
}
